"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

const COPY = {
  goal: { title: "Delete goal", note: "This also removes its tasks and cannot be undone." },
  task: { title: "Delete task", note: "This cannot be undone." },
  routine: {
    title: "Delete routine",
    note: "This cannot be undone. Sessions it already created are kept.",
  },
}

interface DeleteConfirmDialogProps {
  isOpen: boolean
  isDeleting: string | null
  onCancel: () => void
  onConfirm: () => void | Promise<void>
  goalTitle: string
  itemType?: keyof typeof COPY
}

export function DeleteConfirmDialog({
  isOpen,
  isDeleting,
  onCancel,
  onConfirm,
  goalTitle,
  itemType = "goal",
}: DeleteConfirmDialogProps) {
  const { title, note } = COPY[itemType]
  // Callers clear the name when they close the dialog. Keep showing it until
  // the dialog has faded out.
  const [name, setName] = useState(goalTitle)
  if (isOpen && name !== goalTitle) setName(goalTitle)

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete <strong>{name}</strong>? {note}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={!!isDeleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={() => onConfirm()} disabled={!!isDeleting}>
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
