import LocaleSwitcher from "@/components/LocaleSwitcher";
import {getTranslations} from 'next-intl/server';
import ThemeToggle from "@/components/ThemeToggle";
import { getResume } from "@/lib/resume";
import AskMyResume from "@/components/AskMyResume";

export default async function Home({params}: {params: Promise<{locale: 'en' | 'ar'}>}) {
  // Server component: loads translations + resume data on the server for fast first paint.
  const t = await getTranslations();
  const {locale} = await params;
  const resume = await getResume(locale);
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <div className="w-full flex justify-end items-center gap-3">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
        {/* Client-side widget that calls the /api/ask route. */}
        <AskMyResume />
        <section className="w-full">
          <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
            {resume.basics.name}
          </h1>

          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            {resume.basics.location} ·{' '}
            <a className="underline" href={`mailto:${resume.basics.email}`}>
              {resume.basics.email}
            </a>
            {' '}·{' '}
            <a className="underline" href={`tel:${resume.basics.phone}`}>
              {resume.basics.phone}
            </a>
          </p>

          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            <a className="underline" href={resume.basics.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            {' '}·{' '}
            <a className="underline" href={resume.basics.website} target="_blank" rel="noreferrer">
              Website
            </a>
          </p>
        </section>


        <section className="w-full mt-10">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            {t('sections.summary')}
          </h2>

          <ul className="mt-3 list-disc space-y-2 text-zinc-700 dark:text-zinc-300 ps-5">
            {resume.summary.map((item: string) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="w-full mt-10">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            {t('sections.experience')}
          </h2>

          <div className="mt-4 space-y-8">
            {resume.experience.map(
              (job: {
                company: string;
                location: string;
                title: string;
                start: string;
                end: string;
                bullets: string[];
              }) => (
                <article key={`${job.company}-${job.start}`} className="w-full">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-base font-semibold text-black dark:text-zinc-50">
                      {job.company}
                    </h3>

                    <p className="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {job.start} — {job.end}
                    </p>
                  </div>

                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {job.title} · {job.location}
                  </p>

                  <ul className="mt-3 list-disc space-y-2 text-zinc-700 dark:text-zinc-300 ps-5">
                    {job.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </article>
              )
            )}
          </div>
        </section>

        <section className="w-full mt-10">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            {t('sections.skills')}
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Object.entries(resume.skills).map(([key, items]) => (
              <div key={key} className="rounded-lg border border-black/10 p-4 dark:border-white/10">
                <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                  {t(`skillCategories.${key}`)}
                </h3>

                <ul className="mt-2 space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {(items as string[]).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="w-full mt-10">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            {t('sections.education')}
          </h2>

          <div className="mt-4 space-y-4">
            {resume.education.map(
              (edu: {
                school: string;
                location: string;
                credential: string;
                start: string;
                end: string;
              }) => (
                <article key={`${edu.school}-${edu.start}`} className="rounded-lg border border-black/10 p-4 dark:border-white/10">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-base font-semibold text-black dark:text-zinc-50">
                      {edu.school}
                    </h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {edu.start} — {edu.end}
                    </p>
                  </div>

                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {edu.credential} · {edu.location}
                  </p>
                </article>
              )
            )}
          </div>
        </section>

        <section className="w-full mt-10">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            {t('sections.certifications')}
          </h2>

          <ul className="mt-4 space-y-2 text-zinc-700 dark:text-zinc-300">
            {resume.certifications.map((c: {name: string; date: string}) => (
              <li key={`${c.name}-${c.date}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-medium text-black dark:text-zinc-50">{c.name}</span>
                <span className="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">{c.date}</span>
              </li>
            ))}
          </ul>
        </section>

      </main>
    </div>
  );
}
