"use client"

import { useState, useCallback, useEffect } from "react"
import { Mic, MicOff } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SpeechInputProps {
  onTranscript: (text: string) => void
  isDisabled?: boolean
}

export function SpeechInput({ onTranscript, isDisabled }: SpeechInputProps) {
  const [isListening, setIsListening] = useState(false)
  const [recognizer, setRecognizer] = useState<SpeechRecognition | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition
    
    if (!SpeechRecognition) {
      setError("Speech recognition not supported in this browser")
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = "en-US"

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join("")
      
      if (event.results[0].isFinal) {
        onTranscript(transcript)
      }
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error("Speech recognition error:", event.error)
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    setRecognizer(recognition)
  }, [onTranscript])

  const toggleListening = useCallback(() => {
    if (!recognizer) return

    if (isListening) {
      recognizer.stop()
    } else {
      setError(null)
      recognizer.start()
      setIsListening(true)
    }
  }, [recognizer, isListening])

  if (error || !recognizer) {
    return null
  }

  return (
    <Button
      type="button"
      variant={isListening ? "destructive" : "outline"}
      size="icon"
      onClick={toggleListening}
      disabled={isDisabled}
      className="h-[44px] w-[44px]"
      title={isListening ? "Stop listening" : "Start voice input"}
    >
      {isListening ? (
        <Mic className="h-4 w-4 animate-pulse" />
      ) : (
        <MicOff className="h-4 w-4" />
      )}
    </Button>
  )
}