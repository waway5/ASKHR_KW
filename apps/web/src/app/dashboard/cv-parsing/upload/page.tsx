import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Upload, FileText, Sparkles } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

export default async function UploadCVPage() {
  const session = await auth()

  if (!session || session.user?.role !== "hr_admin") {
    redirect("/dashboard")
  }

  // Fetch active job positions
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/job-positions/active`, {
    cache: "no-store",
  })
  const jobs = res.ok ? await res.json() : []

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-violet-50/50 via-purple-50/50 to-fuchsia-50/50 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/cv-parsing">
            <Button variant="ghost" size="icon" className="hover:bg-purple-100">
              <ArrowLeft className="h-4 w-4 text-purple-600" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold gradient-text">Upload CV</h1>
            <p className="text-purple-600/70">Upload and analyze candidate CV with AI</p>
          </div>
        </div>

        <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
          <CardHeader>
            <CardTitle className="text-purple-900">CV Analysis</CardTitle>
            <CardDescription className="text-purple-600/70">
              Upload a PDF CV and let AI match it against job positions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                
                try {
                  const res = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/cv-analysis/upload`,
                    {
                      method: "POST",
                      body: formData,
                    }
                  )

                  if (res.ok) {
                    window.location.href = "/dashboard/cv-parsing"
                  }
                } catch (error) {
                  console.error("Error uploading CV:", error)
                }
              }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <Label htmlFor="candidateName" className="text-purple-900">
                  Candidate Name (Optional)
                </Label>
                <Input
                  id="candidateName"
                  name="candidateName"
                  placeholder="e.g., John Doe"
                  className="border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="jobPositionId" className="text-purple-900">
                  Target Job Position (Optional)
                </Label>
                <select
                  id="jobPositionId"
                  name="jobPositionId"
                  className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-purple-900 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="">Analyze against all active positions</option>
                  {jobs.map((job: any) => (
                    <option key={job.id} value={job.id}>
                      {job.title} ({job.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cv" className="text-purple-900">
                  CV File (PDF)
                </Label>
                <div className="flex items-center justify-center w-full">
                  <label
                    htmlFor="cv"
                    className="flex flex-col items-center justify-center w-full h-64 border-2 border-purple-200 border-dashed rounded-xl cursor-pointer bg-purple-50/50 hover:bg-purple-100/50 transition-colors"
                  >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="w-10 h-10 mb-3 text-purple-400" />
                      <p className="mb-2 text-sm text-purple-600">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-purple-400">PDF only (MAX. 5MB)</p>
                    </div>
                    <Input
                      id="cv"
                      name="cv"
                      type="file"
                      accept=".pdf"
                      required
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          const label = document.getElementById("file-name")
                          if (label) label.textContent = file.name
                        }
                      }}
                    />
                  </label>
                </div>
                <p id="file-name" className="text-sm text-purple-600/70 mt-2"></p>
              </div>

              <div className="flex justify-end gap-3">
                <Link href="/dashboard/cv-parsing">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-purple-200 text-purple-700 hover:bg-purple-50"
                  >
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:shadow-lg transition-all duration-300"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  Upload & Analyze
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
          <CardHeader>
            <CardTitle className="text-purple-900 text-lg">How it works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  step: "1",
                  title: "Upload PDF",
                  desc: "Upload candidate CV in PDF format",
                },
                {
                  step: "2",
                  title: "AI Analysis",
                  desc: "OpenAI extracts skills and experience",
                },
                {
                  step: "3",
                  title: "Get Matches",
                  desc: "Receive match percentages for each job",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="text-center p-4 rounded-xl bg-gradient-to-br from-violet-50 to-purple-50 border border-purple-100"
                >
                  <div className="mx-auto mb-3 h-10 w-10 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 flex items-center justify-center text-white font-bold shadow-md">
                    {item.step}
                  </div>
                  <h3 className="font-semibold text-purple-900 mb-1">{item.title}</h3>
                  <p className="text-sm text-purple-600/70">{item.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
