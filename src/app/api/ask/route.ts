import {NextResponse} from 'next/server';
import {getResume} from '@/lib/resume';
import OpenAI from 'openai';
import {Mistral} from '@mistralai/mistralai';
import {fetchPinnedReposWithReadme} from '@/lib/github';

// Initialize clients once per runtime (Next.js may reuse the module between requests).
const openai = new OpenAI({apiKey: process.env.OPENAI_API_KEY});
const mistral = new Mistral({apiKey: process.env.MISTRAL_API_KEY});

type Source = {title: string; chunkId: string; text: string};

function tokenize(q: string) {
  // Lightweight keyword extraction: normalize, split, drop stopwords, keep informative terms.
  const stop = new Set([
    // English
    'what','which','who','where','when','why','how',
    'do','does','did','have','has','had',
    'i','me','my','you','your','we','our','they','their',
    'a','an','the','and','or','to','of','in','on','for','with',
    'used','use','using','tool','tools','experience',
    'project','projects','build','built','make','made','create','created'
  ]);

  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3)       // drop tiny tokens
    .filter((t) => !stop.has(t));       // drop stopwords
}

function scoreText(text: string, terms: string[], weight = 1) {
  // Very simple scoring: count substring occurrences of each term.
  // (Good enough for small corpora; avoids adding a full search index.)
  const hay = text.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (term.length < 2) continue;
    score += (hay.split(term).length - 1);
  }
  return score * weight;
}

export async function POST(req: Request) {
  try {
    // Validate request shape defensively (avoid throwing on bad JSON / types).
    const body = (await req.json().catch(() => null)) as
      | null
      | {query?: unknown; locale?: unknown};

    const query = typeof body?.query === 'string' ? body.query.trim() : '';
    const locale = body?.locale === 'ar' ? 'ar' : 'en';

    if (!query) {
      return NextResponse.json({error: 'Missing query'}, {status: 400});
    }

    const resume = await getResume(locale);
    const terms = tokenize(query);

    const snippets: Source[] = [];

    // Summary
    for (let i = 0; i < (resume.summary?.length ?? 0); i++) {
      const text = resume.summary[i];
      snippets.push({
        title: locale === 'ar' ? 'الملخص' : 'Summary',
        chunkId: `resume:summary:${i}`,
        text
      });
    }

    // Experience bullets
    for (let j = 0; j < (resume.experience?.length ?? 0); j++) {
      const job = resume.experience[j];
      for (let k = 0; k < (job.bullets?.length ?? 0); k++) {
        snippets.push({
          title: `${job.company} — ${job.title}`,
          chunkId: `resume:experience:${j}:bullet:${k}`,
          text: job.bullets[k]
        });
      }
    }

    // Skills
    const skills = resume.skills ?? {};
    for (const [cat, items] of Object.entries(skills)) {
      for (let i = 0; i < (items as string[]).length; i++) {
        snippets.push({
          title: `${locale === 'ar' ? 'المهارات' : 'Skills'} — ${cat}`,
          chunkId: `resume:skills:${cat}:${i}`,
          text: (items as string[])[i]
        });
      }
    }

    // Education
    for (let i = 0; i < (resume.education?.length ?? 0); i++) {
      const e = resume.education[i];
      const text = `${e.credential} · ${e.school} · ${e.location} · ${e.start} — ${e.end}`;
      snippets.push({
        title: locale === 'ar' ? 'التعليم' : 'Education',
        chunkId: `resume:education:${i}`,
        text
      });
    }

    // Certifications
    for (let i = 0; i < (resume.certifications?.length ?? 0); i++) {
      const c = resume.certifications[i];
      const text = `${c.name} · ${c.date}`;
      snippets.push({
        title: locale === 'ar' ? 'الشهادات' : 'Certifications',
        chunkId: `resume:certifications:${i}`,
        text
      });
    }

    // GitHub pinned repos + README
    // Enrich answers with project context (READMEs), but keep resume weighted higher.
    const pinned = await fetchPinnedReposWithReadme('bakiromar');

    for (const repo of pinned) {
      const base = `${repo.name}\n${repo.description ?? ''}\n${repo.homepageUrl ?? ''}\n${repo.url}`;
      snippets.push({
        title: `GitHub — ${repo.name}`,
        chunkId: `github:${repo.name}:meta`,
        text: base
      });

      const readme = (repo.readmeText || '').replace(/\r/g, '');
      for (let i = 0; i < readme.length; i += 800) {
        // Chunk README to keep prompt sizes bounded and to attribute citations to a stable chunkId.
        const chunk = readme.slice(i, i + 800).trim();
        if (!chunk) continue;

        snippets.push({
          title: `GitHub — ${repo.name} — README`,
          chunkId: `github:${repo.name}:readme:${Math.floor(i / 800)}`,
          text: chunk
        });
      }
    }

    const ranked = snippets
      .map((s) => {
        // Prefer resume matches over GitHub matches for general queries.
        const weight = s.chunkId.startsWith('resume:') ? 3 : 1;
        return {...s, score: scoreText(s.text, terms, weight)};
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      // Keep the prompt small: we only ask the model to cite up to 3 sources.
      .slice(0, 3);

    const sources = ranked.map(({title, chunkId, text}) => ({
      title,
      chunkId,
      text
    }));

    if (sources.length === 0) {
      // No matching snippets: return a helpful, non-hallucinated response.
      const answer =
        locale === 'ar'
          ? 'لم أجد تطابقًا واضحًا في السيرة الذاتية. جرّب صياغة سؤال مختلف أو استخدم كلمات مفتاحية أدق.'
          : "I couldn't find a clear match in the resume. Try rephrasing with more specific keywords.";

      return NextResponse.json({answer, sources});
    }

    const context = sources
      .map((s, i) => `SOURCE ${i + 1}\nTitle: ${s.title}\nChunkId: ${s.chunkId}\nText: ${s.text}`)
      .join('\n\n');

    let answer = '';

    // Primary model (OpenAI), with a fallback (Mistral) so the feature still works if one provider fails.
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              locale === 'ar'
                ? [
                    'أنت مساعد لسيرة ذاتية. أجب باستخدام المصادر فقط.',
                    'اذكر المراجع باستخدام [1] و[2] و[3] حسب SOURCE 1/2/3.',
                    'إذا لم تكن الإجابة موجودة في المصادر، قل: "لا أملك معلومات كافية من السيرة الذاتية للإجابة على ذلك."',
                    'لا تخترع حقائق.',
                    'أجب بالعربية.'
                  ].join('\n')
                : [
                    'You are a resume assistant. Answer using ONLY the SOURCES provided.',
                    'Cite sources using [1], [2], [3] corresponding to SOURCE 1/2/3.',
                    'If the answer is not in the sources, say: "I don’t have enough information from the resume to answer that."',
                    'Do not invent facts.',
                    'Answer in English.'
                  ].join('\n')
          },
          {role: 'user', content: `QUESTION:\n${query}\n\nSOURCES:\n${context}`}
        ]
      });

      answer = completion.choices[0]?.message?.content?.trim() || '';
    } catch {
      const completion = await mistral.chat.complete({
        model: 'mistral-small-latest',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              locale === 'ar'
                ? [
                    'أنت مساعد لسيرة ذاتية. أجب باستخدام المصادر فقط.',
                    'اذكر المراجع باستخدام [1] و[2] و[3] حسب SOURCE 1/2/3.',
                    'إذا لم تكن الإجابة موجودة في المصادر، قل: "لا أملك معلومات كافية من السيرة الذاتية للإجابة على ذلك."',
                    'لا تخترع حقائق.',
                    'أجب بالعربية.'
                  ].join('\n')
                : [
                    'You are a resume assistant. Answer using ONLY the SOURCES provided.',
                    'Cite sources using [1], [2], [3] corresponding to SOURCE 1/2/3.',
                    'If the answer is not in the sources, say: "I don’t have enough information from the resume to answer that."',
                    'Do not invent facts.',
                    'Answer in English.'
                  ].join('\n')
          },
          {role: 'user', content: `QUESTION:\n${query}\n\nSOURCES:\n${context}`}
        ]
      });

      const content = completion.choices?.[0]?.message?.content;
      answer =
        typeof content === 'string'
          ? content.trim()
          : Array.isArray(content)
            ? content
                .map((c: any) => (typeof c?.text === 'string' ? c.text : ''))
                .join('')
                .trim()
            : '';
    }

    return NextResponse.json({answer, sources});
  } catch {
    return NextResponse.json({error: 'Bad request'}, {status: 400});
  }
}