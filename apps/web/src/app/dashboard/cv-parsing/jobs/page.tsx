import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Briefcase, Plus, Pencil, Trash2, Check, X } from "lucide-react"
import { useState } from "react"

interface JobPosition {
  id: string
  title: string
  code: string
  description: string
  isActive: boolean
  _count?: {
    cvAnalyses: number
  }
}

export default async function JobsPage() {
  const session = await auth()

  if (!session || session.user?.role !== "hr_admin") {
    redirect("/dashboard")
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"

  let jobs: JobPosition[] = []
  try {
    const res = await fetch(`${apiUrl}/api/job-positions`, {
      cache: "no-store",
    })
    if (res.ok) {
      jobs = await res.json()
    }
  } catch (error) {
    console.error("Error fetching jobs:", error)
  }

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-violet-50/50 via-purple-50/50 to-fuchsia-50/50 p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Job Positions</h1>
            <p className="text-purple-600/70">Manage job positions for CV matching</p>
          </div>
          <Button
            className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:shadow-lg transition-all duration-300"
            onClick={() => document.getElementById("add-job-modal")?.classList.remove("hidden")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Job Position
          </Button>
        </div>

        {/* Job Positions List */}
        <div className="grid gap-4">
          {jobs.map((job) => (
            <Card key={job.id} className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 flex items-center justify-center shadow-md">
                      <Briefcase className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-purple-900 flex items-center gap-2">
                        {job.title}
                        <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-200">
                          {job.code}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="text-purple-600/70">
                        {job._count?.cvAnalyses || 0} CV analyses
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        job.isActive
                          ? "bg-green-100 text-green-700 border-green-200"
                          : "bg-gray-100 text-gray-500 border-gray-200"
                      }
                    >
                      {job.isActive ? <Check className="h-3 w-3 mr-1" /> : <X className="h-3 w-3 mr-1" />}
                      {job.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-purple-100">
                      <Pencil className="h-4 w-4 text-purple-600" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-100">
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-purple-700/80 leading-relaxed">{job.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {jobs.length === 0 && (
          <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
            <CardContent className="text-center py-12">
              <Briefcase className="h-12 w-12 text-purple-300 mx-auto mb-4" />
              <p className="text-purple-600/70">No job positions yet. Add your first job position to start analyzing CVs.</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Add Job Modal */}
      <div id="add-job-modal" className="hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl bg-white shadow-2xl">
          <CardHeader>
            <CardTitle className="text-purple-900">Add New Job Position</CardTitle>
            <CardDescription className="text-purple-600/70">
              Create a new job position for CV matching
            </CardDescription>
          </CardHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const formData = new FormData(e.currentTarget)
              const data = {
                title: formData.get("title"),
                code: formData.get("code"),
                description: formData.get("description"),
                isActive: true,
              }

              try {
                const res = await fetch(
                  `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/job-positions`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data),
                  }
                )

                if (res.ok) {
                  window.location.reload()
                }
              } catch (error) {
                console.error("Error creating job:", error)
              }
            }}
          >
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-purple-900">Job Title</Label>
                  <Input
                    id="title"
                    name="title"
                    placeholder="e.g., Software Engineer"
                    required
                    className="border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="code" className="text-purple-900">Job Code</Label>
                  <Input
                    id="code"
                    name="code"
                    placeholder="e.g., SE"
                    required
                    className="border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description" className="text-purple-900">Job Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Enter detailed job description..."
                  required
                  rows={6}
                  className="border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                />
              </div>
            </CardContent>
            <CardContent className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById("add-job-modal")?.classList.add("hidden")}
                className="border-purple-200 text-purple-700 hover:bg-purple-50"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:shadow-lg transition-all duration-300"
              >
                Create Job Position
              </Button>
            </CardContent>
          </form>
        </Card>
      </div>
    </div>
  )
}
