import { createFileRoute } from "@tanstack/react-router"

import { Heading } from "@/components/typography/heading"

export const Route = createFileRoute("/(home)/")({
  component: HomePage,
})

function HomePage() {
  return (
    <section className="flex flex-col gap-8">
      <Heading
        eyebrow="Narrative Reality Platform"
        description="Explore persistent worlds, living stories, and real-time experiences."
      >
        Living Worlds
      </Heading>
    </section>
  )
}
