"use client"

import { useState, useRef, useCallback } from "react"

type StreamCallback = (chunk: string) => void
type DoneCallback = () => void

export function useStreamController() {
  const [isLoading, setIsLoading] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)
  const streamQueueRef = useRef<string[]>([])

  const streamMessage = useCallback(
    async (message: string, onChunk: StreamCallback, onDone: DoneCallback) => {
      controllerRef.current = new AbortController()
      setIsLoading(true)

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
          signal: controllerRef.current.signal,
        })

        if (!response.ok) {
          throw new Error("Failed to send message")
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error("No response stream")

        const decoder = new TextDecoder()

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const text = decoder.decode(value, { stream: true })
          onChunk(text)
        }

        onDone()
      } catch (error: any) {
        if (error.name !== "AbortError") {
          throw error
        }
      } finally {
        setIsLoading(false)
        controllerRef.current = null
      }
    },
    []
  )

  const cancelStream = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort()
      controllerRef.current = null
    }
    setIsLoading(false)
  }, [])

  const queueMessage = useCallback((message: string) => {
    streamQueueRef.current.push(message)
  }, [])

  const processQueue = useCallback(
    async (processor: (msg: string) => Promise<void>) => {
      while (streamQueueRef.current.length > 0) {
        const msg = streamQueueRef.current.shift()
        if (msg) await processor(msg)
      }
    },
    []
  )

  return {
    streamMessage,
    cancelStream,
    queueMessage,
    processQueue,
    isLoading,
    isStreaming: () => isLoading && controllerRef.current !== null,
  }
}

export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const debouncedFn = useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      timeoutRef.current = setTimeout(() => {
        callback(...args)
      }, delay)
    },
    [callback, delay]
  ) as T

  return debouncedFn
}