"use client"

import { useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AppWindow,
  ArrowRight,
  BookOpenCheck,
  BookOpenText,
  Check,
  Drama,
  GraduationCap,
  Headphones,
  Languages,
  ListTodo,
  MessageSquareText,
  Target,
  WalletCards,
} from "lucide-react"
import { motion } from "motion/react"

import { ThemeToggle } from "@/components/theme-toggle"
import { AboutHSpace } from "@/components/home/AboutHSpace"
import { MyAppsSection } from "@/components/home/MyAppsSection"
import { Button } from "@/components/ui/button"
import { isAuthenticated } from "@/lib/auth-store"

const workspaces = [
  {
    title: "Planner",
    description: "Tasks, goals and an inbox for quick capture, with a short list for today.",
    icon: ListTodo,
  },
  {
    title: "Finance",
    description: "Income, expenses, budgets and reports, with exact amounts in USD and KRW.",
    icon: WalletCards,
  },
  {
    title: "Learning",
    description:
      "Hengo Learning: vocabulary review, a phrasebook and practice for workplace Korean.",
    icon: GraduationCap,
  },
  {
    title: "My Apps",
    description: "Every app I build in one catalog, plus H-Vault for saved accounts.",
    icon: AppWindow,
  },
]

const learningFeatures = [
  {
    title: "AI Korean Coach",
    description: "Ask in English and get natural Korean back, with grammar and politeness levels.",
    icon: MessageSquareText,
  },
  {
    title: "Workplace Scenarios",
    description: "Role-play standups, code reviews and team meetings.",
    icon: Drama,
  },
  {
    title: "Developer Vocabulary",
    description: "Spaced-repetition decks with audio, tuned to technical terms.",
    icon: BookOpenCheck,
  },
  {
    title: "Foundations",
    description: "Hangul, grammar and core patterns, explained step by step.",
    icon: Languages,
  },
  {
    title: "Listening & Reading",
    description: "Audio drills and short passages graded to your level.",
    icon: Headphones,
  },
  {
    title: "Exam & Interview Prep",
    description: "Rehearse Korean tech interviews and exam-style questions.",
    icon: GraduationCap,
  },
  {
    title: "Daily Phrase & Dev Notes",
    description: "A fresh phrase every day, and a notebook for words and corrections.",
    icon: BookOpenText,
  },
  {
    title: "Goals & Dashboard",
    description: "Learning goals broken into daily steps, on one focused dashboard.",
    icon: Target,
  },
]

// Synthetic sample content for the Overview preview (not real data).
const previewTasks = [
  { title: "Review pull request", done: true },
  { title: "Plan next week", done: false },
  { title: "Pay phone bill", done: false },
]

export default function Home() {
  const router = useRouter()

  // The PWA's start_url and any bookmark to "/" land here regardless of
  // auth state — this is a static marketing page, so already-logged-in
  // users need to be bounced to the real app instead of seeing it again.
  useEffect(() => {
    if (isAuthenticated()) {
      router.replace("/home")
    }
  }, [router])

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-border bg-background px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/icons/h-space-mark.svg"
              unoptimized
              alt=""
              width={32}
              height={32}
              className="size-8 rounded-[22.5%]"
            />
            <span className="text-base font-semibold tracking-tight text-foreground">H-Space</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="hidden text-muted-foreground hover:text-foreground sm:inline-flex"
            >
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <p className="text-sm font-medium text-muted-foreground">
                Personal software workspace
              </p>
              <h1 className="mt-4 text-[2.5rem] font-semibold leading-[1.1] tracking-tight text-foreground sm:text-[3.5rem]">
                My Projects.
                <br />
                One Space.
              </h1>
              <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">
                H-Space is my personal workspace and engineering portfolio. Plan the day, follow
                goals, keep track of money and keep learning Korean, in one calm place that works on
                phone and desktop.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-12 px-6 text-base">
                  <Link href="#my-apps">
                    Explore my apps
                    <ArrowRight aria-hidden="true" className="ml-1.5 size-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                  <Link href="/login">Open H-Space</Link>
                </Button>
              </div>
            </motion.div>

            {/* Overview preview: a still picture of the app's first screen */}
            <figure className="w-full">
              <figcaption className="sr-only">
                Preview of the Overview screen with today&apos;s tasks, a goal and shortcuts
              </figcaption>
              <div
                aria-hidden="true"
                className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Overview</p>
                    <p className="text-xs text-muted-foreground">Monday, December 7</p>
                  </div>
                  <span className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
                    Quick capture
                  </span>
                </div>

                <div className="space-y-5 p-5">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Today</p>
                    <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                      {previewTasks.map((task) => (
                        <li key={task.title} className="flex items-center gap-3 px-3.5 py-2.5">
                          <span
                            className={
                              task.done
                                ? "flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground"
                                : "size-4 rounded-full border border-border"
                            }
                          >
                            {task.done ? <Check className="size-3" /> : null}
                          </span>
                          <span
                            className={
                              task.done
                                ? "text-sm text-muted-foreground line-through"
                                : "text-sm text-foreground"
                            }
                          >
                            {task.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Goals</p>
                    <div className="mt-2 rounded-lg border border-border px-3.5 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-foreground">Ship the new landing page</span>
                        <span className="text-xs text-muted-foreground">On track</span>
                      </div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full w-3/5 rounded-full bg-primary" />
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">3 of 5 tasks done</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Daily shortcuts</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm text-foreground">
                        <WalletCards className="size-4 text-muted-foreground" />
                        Finance
                      </div>
                      <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm text-foreground">
                        <BookOpenCheck className="size-4 text-muted-foreground" />
                        Review flashcards
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </figure>
          </div>
        </section>

        {/* Workspaces */}
        <section
          aria-labelledby="workspaces-title"
          className="border-t border-border px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-6xl">
            <h2
              id="workspaces-title"
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              Four everyday workspaces
            </h2>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              One sign-in, one navigation. Each workspace keeps its own pages as tabs, so the things
              you use daily are never more than a tap away.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {workspaces.map((workspace) => (
                <div key={workspace.title} className="app-surface p-5">
                  <workspace.icon aria-hidden="true" className="size-5 text-muted-foreground" />
                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    {workspace.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {workspace.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-10">
            <MyAppsSection />
            <AboutHSpace />
          </div>
        </div>

        {/* Hengo Learning */}
        <section
          aria-labelledby="learning-title"
          className="border-t border-border px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-6xl">
            <p className="app-kicker">Hengo Learning</p>
            <h2
              id="learning-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              Hengo Learning stays focused on workplace Korean.
            </h2>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              The Korean you actually use on the job, as one dedicated part of H-Space.
            </p>
            <ul className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {learningFeatures.map((feature) => (
                <li key={feature.title} className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <feature.icon aria-hidden="true" className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{feature.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="app-surface mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                One space for your projects.
              </h2>
              <p className="mt-2 text-base text-muted-foreground">
                Plan your day, follow your goals and keep learning, all in one place.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link href="/register">Get started</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <Image
              src="/icons/h-space-mark.svg"
              unoptimized
              alt=""
              width={28}
              height={28}
              className="size-7 rounded-[22.5%]"
            />
            <span className="text-sm font-semibold text-foreground">H-Space</span>
            <span className="text-xs text-muted-foreground">© 2026 H-Space</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link href="/privacy" className="transition-colors hover:text-foreground">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-foreground">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
