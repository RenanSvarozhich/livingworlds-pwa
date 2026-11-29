import * as React from "react"

import { PageBreadcrumb } from "@/components/layout/page-breadcrumb"
import { Heading } from "@/components/typography/heading"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useUpdateBirthDate } from "@/modules/accounts/users/use-update-birth-date"
import type { CurrentUser } from "@/modules/accounts/users/user"

function BirthDateSection({
  user,
  accessToken,
}: {
  user: CurrentUser
  accessToken: string
}) {
  const savedValue = user.settings.birthDate ?? ""
  const [value, setValue] = React.useState(savedValue)
  const [savedMessage, setSavedMessage] = React.useState(false)
  const mutation = useUpdateBirthDate(user, accessToken)

  const today = new Date().toISOString().slice(0, 10)
  const isDirty = value !== savedValue

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSavedMessage(false)
    mutation.mutate(value || null, {
      onSuccess: () => {
        setSavedMessage(true)
      },
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-2xl bg-card p-5 inset-ring inset-ring-border"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="birth-date" className="type-headline text-foreground">
          Birth date
        </label>
        <p className="type-footnote text-muted-foreground">
          Private: only apps you allow can see it.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          id="birth-date"
          type="date"
          min="1900-01-01"
          max={today}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setSavedMessage(false)
          }}
          className="sm:max-w-xs"
        />
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={mutation.isPending || !isDirty}>
            Save
          </Button>
          {value ? (
            <Button
              type="button"
              variant="secondary"
              disabled={mutation.isPending}
              onClick={() => {
                setValue("")
                setSavedMessage(false)
              }}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {mutation.isError ? (
        <p role="alert" className="type-footnote text-destructive">
          {mutation.error.message}
        </p>
      ) : null}
      {savedMessage ? (
        <p role="status" className="type-footnote text-success">
          Birth date saved.
        </p>
      ) : null}
    </form>
  )
}

/** The signed-in state the page needs, supplied by whoever knows the session. */
export type SettingsPageProps = {
  user: CurrentUser | null
  accessToken: string | undefined
  isLoading: boolean
  onLogin: () => void
}

/** `/accounts/settings`: the signed-in user's account settings. */
export function SettingsPage({
  user,
  accessToken,
  isLoading,
  onLogin,
}: SettingsPageProps) {
  return (
    <section className="flex flex-col gap-6">
      <PageBreadcrumb items={[{ label: "Accounts" }]} />
      <Heading
        eyebrow="Account"
        description="Manage your personal account preferences."
      >
        Settings
      </Heading>

      {isLoading ? (
        // Shaped like the section it stands in for, so nothing moves when it loads.
        <div
          aria-label="Loading settings"
          className="flex flex-col gap-4 rounded-2xl bg-card p-5 inset-ring inset-ring-border"
        >
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-5.5 w-24 rounded-md" />
            <Skeleton className="h-4.5 w-full max-w-sm rounded-md" />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Skeleton className="h-9 w-full rounded-3xl sm:max-w-xs" />
            <Skeleton className="h-9 w-16 rounded-3xl" />
          </div>
        </div>
      ) : user && accessToken ? (
        <BirthDateSection key={user.id} user={user} accessToken={accessToken} />
      ) : (
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-card p-5 inset-ring inset-ring-border">
          <p className="type-subheadline text-muted-foreground">
            Log in to view or update your settings.
          </p>
          <Button onClick={onLogin}>Log in</Button>
        </div>
      )}
    </section>
  )
}
