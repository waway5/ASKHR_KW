import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

function ChatBubbleSkeleton() {
  return (
    <div className="flex gap-3">
      <Skeleton className="h-8 w-8 rounded-full" />
      <div className="space-y-2 max-w-[75%]">
        <Skeleton className="h-16 w-64 rounded-2xl" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  )
}

function PolicyCardSkeleton() {
  return (
    <div className="max-w-md space-y-3">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-8 w-24" />
    </div>
  )
}

export { Skeleton, ChatBubbleSkeleton, PolicyCardSkeleton }