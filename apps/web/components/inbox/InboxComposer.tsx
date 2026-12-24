"use client"

import { useRef } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useInboxMutations } from "@/hooks/useInbox"
import { EMPTY_DRAFT, useInboxDraft } from "@/hooks/useInboxDraft"
import { getApiErrorMessage } from "@/lib/api"
import {
  INBOX_ITEM_TYPES,
  validateInboxItemInput,
  type InboxItem,
  type InboxItemType,
} from "@/lib/inbox"

/**
 * The one way to add an Inbox item, on the Inbox page only. Quick capture (the
 * dialog on Home and in the Quick Switcher) was removed on 2026-12-11 and
 * stays removed. The type can be picked once there is text; organizing comes
 * later.
 *
 * The field empties at once, so the next thought can be typed while this one
 * is saved. If saving fails, the text comes back.
 */
export function InboxComposer({ onAdded }: { onAdded?: (item: InboxItem) => void }) {
  const { capture } = useInboxMutations()
  const [{ text, itemType }, setDraft] = useInboxDraft()
  const field = useRef<HTMLTextAreaElement>(null)

  const content = text.trim()
  const error = validateInboxItemInput({ content }).content

  const add = async () => {
    if (error) return
    setDraft(() => EMPTY_DRAFT)
    // Straight from the tap, or an iPhone closes its keyboard.
    field.current?.focus()
    try {
      const item = await capture.mutateAsync({ content, itemType })
      toast.success("Added to your inbox")
      onAdded?.(item)
    } catch (e) {
      setDraft((since) => ({ text: since.text ? `${content}\n${since.text}` : content, itemType }))
      toast.error("Couldn't add that. Your text is back in the Inbox field.", {
        description: getApiErrorMessage(e, "Please try again."),
      })
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void add()
      }}
      className="space-y-2"
    >
      <div className="flex items-start gap-2">
        <Textarea
          ref={field}
          rows={1}
          value={text}
          onChange={(event) => setDraft((current) => ({ ...current, text: event.target.value }))}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey) return
            // The Enter that finishes a Korean syllable must not add the item.
            // Safari doesn't report it as composing, only with key code 229.
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            event.preventDefault()
            void add()
          }}
          enterKeyHint="done"
          placeholder="Idea, task or note…"
          aria-label="Add to your inbox"
          aria-invalid={(content !== "" && Boolean(error)) || undefined}
          aria-describedby={content !== "" && error ? "inbox-composer-error" : undefined}
          className="max-h-60 min-h-11 min-w-0 flex-1 py-2.25 supports-[field-sizing:content]:resize-none"
        />
        <Button type="submit" className="h-11 shrink-0" disabled={Boolean(error)}>
          {capture.isPending && !content ? "Adding…" : "Add"}
        </Button>
      </div>

      {content !== "" && error && (
        <p id="inbox-composer-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {content !== "" && (
        <Select
          value={itemType}
          onValueChange={(value) =>
            setDraft((current) => ({ ...current, itemType: value as InboxItemType }))
          }
        >
          <SelectTrigger className="w-44" aria-label="Type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {INBOX_ITEM_TYPES.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </form>
  )
}
