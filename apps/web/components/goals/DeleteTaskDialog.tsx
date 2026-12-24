"use client"

import { DeleteConfirmDialog } from "@/components/goals/DeleteConfirmDialog"
import type { Task } from "@/lib/tasks"

/** Asks before a task is deleted. Open while `task` is set. */
export function DeleteTaskDialog({
  task,
  onClose,
  onDelete,
}: {
  task: Task | null
  onClose: () => void
  onDelete: (task: Task) => void
}) {
  return (
    <DeleteConfirmDialog
      isOpen={task !== null}
      isDeleting={null}
      onCancel={onClose}
      onConfirm={() => {
        if (task) onDelete(task)
        onClose()
      }}
      goalTitle={task?.title || task?.description || "this task"}
      itemType="task"
    />
  )
}
