"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { ClipboardCopy, ExternalLink, MessageCircle, RotateCcw } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { CHATGPT_URL, KOREAN_WORKPLACE_PRACTICE_PROMPT } from "@/lib/korean-coach/chatgpt-prompt"

/**
 * Korean practice in the learner's own ChatGPT account. H-Space shows a
 * starter prompt to review and edit, copies it, and opens ChatGPT in a new
 * tab. No API call and no paid AI: nothing said there is saved, scored, or
 * synced back. New words are saved by hand in Vocabulary.
 */
export function ChatGptPracticeCard() {
  const headingId = useId()
  const promptId = useId()
  const hintId = useId()
  const [prompt, setPrompt] = useState(KOREAN_WORKPLACE_PRACTICE_PROMPT)
  const edited = prompt !== KOREAN_WORKPLACE_PRACTICE_PROMPT
  const canCopy = prompt.trim().length > 0

  async function copyPrompt() {
    if (!canCopy) return
    try {
      await navigator.clipboard.writeText(prompt)
      toast.success("Prompt copied — paste it into ChatGPT")
    } catch {
      // Clipboard blocked: the prompt is already on screen to copy by hand.
      toast.error("Couldn't copy. Select the prompt and copy it yourself.")
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-border bg-muted/20 p-4 sm:p-5"
    >
      <h3 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <MessageCircle aria-hidden="true" className="size-4 text-primary" />
        Practice in ChatGPT
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Practice workplace Korean with your own ChatGPT account. It runs in ChatGPT, outside H-Space
        — nothing you write there is saved, scored, or synced here.
      </p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Read the prompt and change anything you like.</li>
        <li>Copy it, open ChatGPT, and paste it.</li>
        <li>
          Save new words in{" "}
          <Link
            href="/vocab"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            Vocabulary
          </Link>{" "}
          to review them as flashcards.
        </li>
      </ol>

      <label htmlFor={promptId} className="mt-4 block text-sm font-medium text-foreground">
        Prompt
      </label>
      <Textarea
        id={promptId}
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        aria-describedby={hintId}
        spellCheck={false}
        className="mt-1.5 max-h-80 overflow-auto text-sm leading-relaxed"
      />
      <p id={hintId} className="mt-1 text-xs text-muted-foreground">
        This is exactly what you&apos;ll paste. It holds no personal or company details — keep it
        that way.
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button
          type="button"
          onClick={() => void copyPrompt()}
          disabled={!canCopy}
          className="h-11"
        >
          <ClipboardCopy aria-hidden="true" /> Copy prompt
        </Button>
        <Button asChild variant="outline" className="h-11">
          <a href={CHATGPT_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" /> Open ChatGPT
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Button>
        {edited && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setPrompt(KOREAN_WORKPLACE_PRACTICE_PROMPT)}
            className="h-11"
          >
            <RotateCcw aria-hidden="true" /> Reset prompt
          </Button>
        )}
      </div>
    </section>
  )
}
