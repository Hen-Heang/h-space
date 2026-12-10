"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import {
  FileUp,
  FlaskConical,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  LockKeyhole,
  ShieldAlert,
  Plus,
  CloudOff,
  RefreshCw,
  SearchX,
  Star,
  Vault,
  WifiOff,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getApiErrorMessage, newVaultItemId, resetVaultDemoData } from "@/lib/api"
import { setVaultStepUpPrompt } from "@/lib/api/vault-http"
import { getUserId } from "@/lib/auth-store"
import {
  currentVaultKey,
  useVaultAccounts,
  useVaultKeyset,
  useVaultMutations,
  useVaultUnlocked,
} from "@/hooks/useVault"
import { containerVariants, itemVariants } from "@/lib/motion"
import {
  accountToFormValues,
  applyVaultFilters,
  countByCategory,
  defaultVaultFilters,
  formValuesToInput,
  getCategoryLabel,
  hasActiveVaultFilters,
  VAULT_CATEGORIES,
  vaultStats,
  type VaultAccount,
  type VaultAccountFormValues,
  type VaultFilters,
} from "@/lib/vault"
import { cn } from "@/lib/utils"
import {
  decryptVaultPassword,
  encryptVaultPassword,
  VaultDecryptError,
  type VaultKey,
} from "@/lib/vault-crypto"
import { lockVault, setVaultKey } from "@/lib/vault-session"
import { categoryStyle } from "./vaultMeta"
import { accountTitle, VaultAccountCard, type VaultAccountActions } from "./VaultAccountCard"
import { VaultAccountRow } from "./VaultAccountRow"
import { VaultAccountDetailsDialog } from "./VaultAccountDetailsDialog"
import { VaultAccountFormDialog } from "./VaultAccountFormDialog"
import { VaultChangePasswordDialog } from "./VaultChangePasswordDialog"
import { copyPassword, PasswordNotice } from "./VaultAccountParts"
import { VaultDeleteDialog } from "./VaultDeleteDialog"
import { VaultEmptyState } from "./VaultEmptyState"
import { VaultToolbar } from "./VaultToolbar"
import { VaultImportDialog } from "./VaultImportDialog"
import { VaultStepUpDialog } from "./VaultStepUpDialog"
import { VaultUnlockDialog } from "./VaultUnlockDialog"

type FormState = { mode: "create" } | { mode: "edit"; account: VaultAccount } | null
type AccountLayout = "cards" | "list"

function StatTile({
  label,
  value,
  onClick,
  active,
}: {
  label: string
  value: string
  onClick?: () => void
  active?: boolean
}) {
  const content = (
    <>
      <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </span>
      <span className="mt-0.5 text-xs font-medium text-muted-foreground">{label}</span>
    </>
  )
  const className = cn(
    "flex min-h-20 flex-col justify-center rounded-xl border bg-card px-4 py-3 text-left",
    active ? "border-primary/50 ring-1 ring-primary/30" : "border-border",
  )
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        className,
        "outline-none transition-colors hover:border-primary/30 focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  )
}

function AccountCollection({
  accounts,
  actions,
  layout,
}: {
  accounts: VaultAccount[]
  actions: VaultAccountActions
  layout: AccountLayout
}) {
  if (layout === "list") {
    return (
      <ul className="app-surface divide-y divide-border overflow-hidden">
        {accounts.map((account) => (
          <li key={account.id} className="min-w-0">
            <VaultAccountRow account={account} {...actions} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {accounts.map((account) => (
        <li key={account.id} className="min-w-0">
          <VaultAccountCard account={account} {...actions} />
        </li>
      ))}
    </ul>
  )
}

export function VaultDashboard() {
  const userId = getUserId()
  const { accounts, loading, locked, error, unavailable, retry, retrying, isLive, mfaRequired } =
    useVaultAccounts()
  const vaultKeyset = useVaultKeyset()
  const { create, update, setFavorite, remove, createMany, saveKeyset, reset } = useVaultMutations()
  const needsMfa = mfaRequired || vaultKeyset.mfaRequired

  const [filters, setFilters] = useState<VaultFilters>(defaultVaultFilters)
  const [grouped, setGrouped] = useState(false)
  const [accountLayout, setAccountLayout] = useState<AccountLayout>("cards")
  const [formState, setFormState] = useState<FormState>(null)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<VaultAccount | null>(null)
  const [unlockOpen, setUnlockOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const unlockRequest = useRef<{
    resolve: (key: VaultKey) => void
    reject: (reason: Error) => void
  } | null>(null)
  const unlocked = useVaultUnlocked()

  // Step-up prompt for reset and keyset replacement: vault-http asks it when a
  // route answers VAULT_STEP_UP_REQUIRED, then retries once.
  const [stepUpOpen, setStepUpOpen] = useState(false)
  const stepUpResult = useRef<((verified: boolean) => void) | null>(null)
  useEffect(
    () =>
      setVaultStepUpPrompt(
        () =>
          new Promise<boolean>((resolve) => {
            stepUpResult.current?.(false) // an older prompt still open counts as cancelled
            stepUpResult.current = resolve
            setStepUpOpen(true)
          }),
      ),
    [],
  )
  const finishStepUp = (verified: boolean) => {
    setStepUpOpen(false)
    stepUpResult.current?.(verified)
    stepUpResult.current = null
  }

  const stats = useMemo(() => vaultStats(accounts), [accounts])
  const categoryCounts = useMemo(() => countByCategory(accounts), [accounts])
  const visible = useMemo(() => applyVaultFilters(accounts, filters), [accounts, filters])
  // Derived from the live list so the details dialog reflects edits/favorites
  // immediately and closes by itself if the account is deleted.
  const detailsAccount = accounts.find((a) => a.id === detailsId) ?? null

  const editingAccount = formState?.mode === "edit" ? formState.account : null
  // Memoized: the form dialog resets whenever this identity changes.
  const formInitialValues = useMemo(
    () => (editingAccount ? accountToFormValues(editingAccount) : undefined),
    [editingAccount],
  )

  const patchFilters = (patch: Partial<VaultFilters>) => setFilters((f) => ({ ...f, ...patch }))
  const clearFilters = () => setFilters((f) => ({ ...defaultVaultFilters, sort: f.sort }))

  /** The unlocked key, asking for the master password first if needed. Rejects on cancel. */
  const requestKey = (): Promise<VaultKey> => {
    const key = currentVaultKey()
    if (key) return Promise.resolve(key)
    unlockRequest.current?.reject(new Error("Unlock cancelled."))
    return new Promise<VaultKey>((resolve, reject) => {
      unlockRequest.current = { resolve, reject }
      setUnlockOpen(true)
    })
  }

  const finishUnlock = (key: VaultKey | null) => {
    setUnlockOpen(false)
    const request = unlockRequest.current
    unlockRequest.current = null
    if (key) {
      setVaultKey(key)
      request?.resolve(key)
    } else {
      request?.reject(new Error("Unlock cancelled."))
    }
  }

  /** Decrypts one account's password in the browser; null when cancelled or failed. */
  const decryptFor = async (account: VaultAccount): Promise<string | null> => {
    if (!account.passwordCiphertext) return null
    let key: VaultKey
    try {
      key = await requestKey()
    } catch {
      return null
    }
    try {
      return await decryptVaultPassword(account.passwordCiphertext, account.id, key)
    } catch (err) {
      // Encrypted under another vault key (e.g. saved before a reset), or the
      // envelope was moved from another account.
      toast.error(
        err instanceof VaultDecryptError
          ? "This password can't be decrypted with this vault's key."
          : "Couldn't decrypt the password.",
      )
      return null
    }
  }

  const handleCopyPassword = async (account: VaultAccount) => {
    const value = await decryptFor(account)
    if (value != null) await copyPassword(value)
  }

  const handleSubmit = async (values: VaultAccountFormValues) => {
    const base = formValuesToInput(values)
    const editing = formState?.mode === "edit" ? formState.account : null
    // The id comes first: the password envelope is bound to it.
    const id = editing?.id ?? newVaultItemId()
    // Encrypt BEFORE anything leaves the form: only envelopes are ever sent.
    // With hspace-api the whole account is encrypted too, so any save needs
    // the key.
    const wantsPassword = Boolean(values.password && !values.removePassword)
    let key: VaultKey | null = null
    if (wantsPassword || isLive) {
      try {
        key = await requestKey()
      } catch (err) {
        toast.error("Unlock your vault with your master password to save.")
        throw err
      }
    }
    let passwordCiphertext: string | null | undefined
    if (wantsPassword && key) {
      passwordCiphertext = await encryptVaultPassword(values.password, id, key)
    } else if (values.removePassword) {
      passwordCiphertext = null
    }
    const input = passwordCiphertext === undefined ? base : { ...base, passwordCiphertext }
    try {
      if (editing) {
        await update.mutateAsync({ account: editing, data: input })
        toast.success(`Saved ${input.serviceName}`)
      } else {
        await create.mutateAsync({ id, data: input })
        toast.success(`Added ${input.serviceName}`)
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Couldn't save the account. Please try again."))
      throw err
    }
  }

  const handleToggleFavorite = async (account: VaultAccount) => {
    try {
      await setFavorite.mutateAsync({ account, isFavorite: !account.isFavorite })
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Couldn't update favorite."))
    }
  }

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return
    const title = accountTitle(pendingDelete)
    try {
      await remove.mutateAsync(pendingDelete.id)
      toast.success(`Deleted ${title}`)
      setPendingDelete(null)
      if (detailsId === pendingDelete.id) setDetailsId(null)
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Couldn't delete the account."))
    }
  }

  const cardActions = {
    onView: (account: VaultAccount) => setDetailsId(account.id),
    onEdit: (account: VaultAccount) => setFormState({ mode: "edit", account }),
    onDelete: (account: VaultAccount) => setPendingDelete(account),
    onToggleFavorite: handleToggleFavorite,
    onCopyPassword: handleCopyPassword,
  }

  const addButton = (
    <Button onClick={() => setFormState({ mode: "create" })} className="min-h-11">
      <Plus aria-hidden="true" />
      Add account
    </Button>
  )

  const renderLoadError = (
    title: string,
    isUnavailable: boolean,
    onRetry: () => void,
    isRetrying: boolean,
  ) => (
    <VaultEmptyState
      tone="error"
      icon={isUnavailable ? CloudOff : WifiOff}
      title={title}
      description={
        isUnavailable
          ? "H-Vault isn't switched on here yet. Nothing was changed, and your saved accounts are safe and still encrypted. Check back later."
          : "Check your connection and try again. Nothing was changed."
      }
      actions={
        <Button variant="outline" onClick={onRetry} disabled={isRetrying} className="min-h-11">
          <RefreshCw className={cn(isRetrying && "animate-spin")} aria-hidden="true" />
          Try again
        </Button>
      }
    />
  )

  const renderResults = () => {
    if (needsMfa) {
      return (
        <VaultEmptyState
          tone="error"
          icon={ShieldAlert}
          title="Turn on two-step verification first"
          description="H-Vault only opens for accounts protected by an authenticator app, so a stolen password alone can't reach it."
          actions={
            <Button asChild>
              <Link href="/settings/security">Open security settings</Link>
            </Button>
          }
        />
      )
    }

    // The keyset is needed to unlock, so a failure to load it is shown here,
    // not behind a disabled Unlock button that reads like a wrong password.
    if (vaultKeyset.error) {
      return renderLoadError(
        vaultKeyset.error,
        vaultKeyset.unavailable,
        () => vaultKeyset.retry(),
        vaultKeyset.retrying,
      )
    }

    if (locked) {
      const settingUp = !vaultKeyset.loading && vaultKeyset.keyset == null
      return (
        <VaultEmptyState
          icon={LockKeyhole}
          title={settingUp ? "Set up your vault" : "Your vault is locked"}
          description={
            settingUp
              ? "Everything you save is encrypted in this browser with a master password only you know, then synced to your other devices."
              : "Enter your master password to see your accounts. They're encrypted until you do."
          }
          actions={
            <Button
              onClick={() => requestKey().catch(() => {})}
              disabled={vaultKeyset.loading || Boolean(vaultKeyset.error)}
              className="min-h-11"
            >
              <LockKeyhole aria-hidden="true" />
              {settingUp ? "Set up vault" : "Unlock vault"}
            </Button>
          }
        />
      )
    }

    if (loading) {
      return (
        <div
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          aria-busy="true"
          aria-label="Loading accounts"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <Skeleton className="mt-4 h-11 w-full rounded-xl" />
              <Skeleton className="mt-3 h-4 w-2/3" />
            </div>
          ))}
        </div>
      )
    }

    if (error) return renderLoadError(error, unavailable, () => retry(), retrying)

    if (accounts.length === 0) {
      return (
        <VaultEmptyState
          icon={Vault}
          title="No accounts yet"
          description="Add the services you use and which email or username belongs to each — no passwords needed."
          actions={
            <>
              {addButton}
              {!isLive && (
                <Button
                  variant="outline"
                  onClick={() => {
                    resetVaultDemoData()
                    retry()
                  }}
                >
                  Restore sample data
                </Button>
              )}
            </>
          }
        />
      )
    }

    if (visible.length === 0) {
      let empty: { icon: LucideIcon; title: string; description: string }
      if (filters.query.trim()) {
        empty = {
          icon: SearchX,
          title: `No accounts match “${filters.query.trim()}”`,
          description: "Try a service name, label, email, or username — or clear the filters.",
        }
      } else if (filters.view === "favorites") {
        empty = {
          icon: Star,
          title: "No favorites yet",
          description: "Tap the star on an account to keep it here for quick access.",
        }
      } else if (filters.category !== "all") {
        empty = {
          icon: categoryStyle(filters.category).icon,
          title: `No accounts in ${getCategoryLabel(filters.category)}`,
          description: "Add one, or look in another category.",
        }
      } else {
        empty = {
          icon: SearchX,
          title: "No accounts match these filters",
          description: "Try a different status or clear the filters.",
        }
      }
      return (
        <VaultEmptyState
          {...empty}
          actions={
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      )
    }

    if (grouped) {
      const known = VAULT_CATEGORIES.map((c) => c.id as string)
      const groupIds = [
        ...known,
        ...Array.from(new Set(visible.map((a) => a.category))).filter((c) => !known.includes(c)),
      ]
      return (
        <div className="space-y-6">
          {groupIds.map((categoryId) => {
            const items = visible.filter((a) => a.category === categoryId)
            if (items.length === 0) return null
            const { icon: Icon } = categoryStyle(categoryId)
            return (
              <section key={categoryId} aria-labelledby={`vault-group-${categoryId}`}>
                <h2
                  id={`vault-group-${categoryId}`}
                  className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-foreground"
                >
                  <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                  {getCategoryLabel(categoryId)}
                  <span className="text-xs font-medium text-muted-foreground">{items.length}</span>
                </h2>
                <AccountCollection accounts={items} actions={cardActions} layout={accountLayout} />
              </section>
            )
          })}
        </div>
      )
    }

    return <AccountCollection accounts={visible} actions={cardActions} layout={accountLayout} />
  }

  const statValue = (n: number) => (loading ? "…" : String(n))
  const filtersActive = hasActiveVaultFilters(filters)
  // Counters mean nothing while locked, gated behind MFA, or when the vault
  // can't be read (e.g. 503 VAULT_NOT_CONFIGURED): hide them rather than show 0.
  const showCounters = !locked && !needsMfa && !error && !vaultKeyset.error

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-5 pb-12 sm:space-y-6"
    >
      {/* No second hero: the shell header already titles the page
          ("My Apps / H-Vault") and the workspace tabs sit above. One line of
          description, then the vault's actions. Layout only — every action
          below is unchanged. */}
      <motion.header variants={itemVariants}>
        <h2 className="sr-only">Account vault</h2>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-2xl text-sm text-muted-foreground">
            Quickly find the right login for each service, organized by category.
          </p>
          <div className="flex w-full flex-col gap-2 min-[420px]:flex-row min-[420px]:flex-wrap sm:w-auto lg:justify-end">
            {!locked && !needsMfa && (
              <>
                {addButton}
                <Button variant="outline" onClick={() => setImportOpen(true)} className="min-h-11">
                  <FileUp aria-hidden="true" />
                  Import CSV
                </Button>
              </>
            )}
            {unlocked && vaultKeyset.keyset && (
              <Button
                variant="outline"
                onClick={() => setChangePasswordOpen(true)}
                className="min-h-11"
              >
                <KeyRound aria-hidden="true" />
                Change master password
              </Button>
            )}
            {unlocked && (
              <Button
                variant="outline"
                onClick={() => {
                  lockVault()
                  toast.success("Vault locked")
                }}
                className="min-h-11"
              >
                <Lock aria-hidden="true" />
                Lock vault
              </Button>
            )}
          </div>
        </div>
      </motion.header>

      <motion.div variants={itemVariants} className="space-y-3">
        <PasswordNotice />
        {!isLive && (
          <p
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-3 text-sm leading-6 text-foreground"
          >
            <FlaskConical
              className="mt-0.5 size-4.5 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold">Demo mode.</strong> Showing fictional sample
              accounts saved only in this browser. Syncing to your H-Space account starts once
              H-Vault&apos;s server side passes its security review and is turned on.
            </span>
          </p>
        )}
      </motion.div>

      {locked && !needsMfa && !vaultKeyset.error && !vaultKeyset.loading && vaultKeyset.keyset && (
        <motion.p variants={itemVariants} className="text-sm text-muted-foreground">
          Unlock to see your items
        </motion.p>
      )}

      {showCounters && (
        <motion.section
          variants={itemVariants}
          aria-label="Overview"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <StatTile
            label="Total accounts"
            value={statValue(stats.total)}
            active={!filtersActive}
            onClick={clearFilters}
          />
          <StatTile
            label="Favorites"
            value={statValue(stats.favorites)}
            active={filters.view === "favorites"}
            onClick={() =>
              patchFilters({ view: filters.view === "favorites" ? "all" : "favorites" })
            }
          />
          <StatTile label="Categories" value={statValue(stats.categories)} />
          <StatTile
            label="Needs review"
            value={statValue(stats.needsReview)}
            active={filters.status === "needs_review"}
            onClick={() =>
              patchFilters({ status: filters.status === "needs_review" ? "all" : "needs_review" })
            }
          />
        </motion.section>
      )}

      <motion.div variants={itemVariants}>
        <VaultToolbar
          filters={filters}
          onChange={patchFilters}
          categoryCounts={categoryCounts}
          grouped={grouped}
          onGroupedChange={setGrouped}
        />
      </motion.div>

      <motion.div variants={itemVariants} className="space-y-3">
        {!loading && !error && accounts.length > 0 && (
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {visible.length === accounts.length
                ? `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`
                : `${visible.length} of ${accounts.length} accounts`}
            </p>
            <div className="flex items-center gap-2">
              {filtersActive && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
              <div
                role="group"
                aria-label="Account layout"
                className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-1"
              >
                <button
                  type="button"
                  aria-label="Card view"
                  aria-pressed={accountLayout === "cards"}
                  onClick={() => setAccountLayout("cards")}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:size-11",
                    accountLayout === "cards" && "bg-background text-foreground shadow-sm",
                  )}
                >
                  <LayoutGrid className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Compact list view"
                  aria-pressed={accountLayout === "list"}
                  onClick={() => setAccountLayout("list")}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:size-11",
                    accountLayout === "list" && "bg-background text-foreground shadow-sm",
                  )}
                >
                  <List className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
        {renderResults()}
      </motion.div>

      <VaultAccountFormDialog
        open={formState != null}
        onOpenChange={(open) => !open && setFormState(null)}
        mode={formState?.mode ?? "create"}
        initialValues={formInitialValues}
        hasSavedPassword={Boolean(editingAccount?.passwordCiphertext)}
        onSubmit={handleSubmit}
      />

      <VaultAccountDetailsDialog
        account={formState || pendingDelete ? null : detailsAccount}
        onOpenChange={(open) => !open && setDetailsId(null)}
        onEdit={cardActions.onEdit}
        onDelete={cardActions.onDelete}
        onToggleFavorite={handleToggleFavorite}
        onCopyPassword={handleCopyPassword}
        onRevealPassword={decryptFor}
      />

      <VaultImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        existingAccounts={accounts}
        requestKey={requestKey}
        requireUnlock={isLive}
        importItems={(items, onProgress) => createMany.mutateAsync({ items, onProgress })}
      />

      {userId && (
        <VaultUnlockDialog
          open={unlockOpen}
          userId={userId}
          keyset={vaultKeyset.keyset}
          live={isLive}
          saveKeyset={(data, version) => saveKeyset.mutateAsync({ data, version })}
          onReset={() => reset.mutateAsync()}
          onUnlocked={(key) => finishUnlock(key)}
          onCancel={() => finishUnlock(null)}
        />
      )}

      {userId && (
        <VaultChangePasswordDialog
          open={changePasswordOpen}
          userId={userId}
          keyset={vaultKeyset.keyset}
          saveKeyset={(data, version) => saveKeyset.mutateAsync({ data, version })}
          onChanged={(key) => {
            setVaultKey(key)
            toast.success("Master password changed")
          }}
          onOpenChange={setChangePasswordOpen}
        />
      )}

      <VaultDeleteDialog
        account={pendingDelete}
        deleting={remove.isPending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      <VaultStepUpDialog open={stepUpOpen} onDone={finishStepUp} />
    </motion.div>
  )
}
