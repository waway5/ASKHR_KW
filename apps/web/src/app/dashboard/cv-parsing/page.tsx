import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileSearch, Plus, Briefcase, BarChart3 } from "lucide-react"
import Link from "next/link"

interface Analysis {
  id: string
  candidateName: string | null
  fileName: string
  matchPercentage: number | null
  status: string
  createdAt: string
  jobPosition?: {
    title: string
  }
}

interface JobPosition {
  id: string
  title: string
  isActive: boolean
  _count?: {
    cvAnalyses: number
  }
}

export default async function CVParsingPage() {
  const session = await auth()

  if (!session) {
    redirect("/login")
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"

  let analyses: Analysis[] = []
  let jobs: JobPosition[] = []

  try {
    const [analysesRes, jobsRes] = await Promise.all([
      fetch(`${apiUrl}/api/cv-analysis`, { cache: "no-store" }),
      fetch(`${apiUrl}/api/job-positions`, { cache: "no-store" }),
    ])

    if (analysesRes.ok) analyses = await analysesRes.json()
    if (jobsRes.ok) jobs = await jobsRes.json()
  } catch (error) {
    console.error("Error fetching data:", error)
  }

  const activeJobs = jobs.filter((j) => j.isActive)
  const completedAnalyses = analyses.filter((a) => a.status === "completed")
  const avgMatch =
    completedAnalyses.length > 0
      ? Math.round(
          completedAnalyses.reduce((acc, a) => acc + (a.matchPercentage || 0), 0) /
            completedAnalyses.length
        )
      : 0

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-violet-50/50 via-purple-50/50 to-fuchsia-50/50 p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold gradient-text">CV Parsing</h1>
            <p className="text-purple-600/70">Upload and analyze candidate CVs with AI</p>
          </div>
          <div className="flex gap-3">
            <Link href="/dashboard/cv-parsing/jobs">
              <Button variant="outline" className="border-purple-200 text-purple-700 hover:bg-purple-50">
                <Briefcase className="h-4 w-4 mr-2" />
                Manage Jobs
              </Button>
            </Link>
            <Link href="/dashboard/cv-parsing/upload">
              <Button className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:shadow-lg transition-all duration-300">
                <Plus className="h-4 w-4 mr-2" />
                Upload CV
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-900">Active Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold gradient-text">{activeJobs.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-900">CVs Analyzed</CardTitle>
              <FileSearch className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold gradient-text">{completedAnalyses.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-900">Avg Match Score</CardTitle>
              <BarChart3 className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold gradient-text">{avgMatch}%</div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Analyses */}
        <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
          <CardHeader>
            <CardTitle className="text-purple-900">Recent CV Analyses</CardTitle>
            <CardDescription className="text-purple-600/70">
              Latest candidate CV analysis results
            </CardDescription>
          </CardHeader>
          <CardContent>
            {analyses.length === 0 ? (
              <div className="text-center py-8 text-purple-600/70">
                No CV analyses yet. Upload your first CV to get started.
              </div>
            ) : (
              <div className="space-y-4">
                {analyses.slice(0, 10).map((analysis) => (
                  <div
                    key={analysis.id}
                    className="flex items-center justify-between rounded-xl border border-purple-100 bg-white/50 p-4 hover:shadow-md transition-all duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 flex items-center justify-center shadow-md">
                        <FileSearch className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-medium text-purple-900">
                          {analysis.candidateName || analysis.fileName}
                        </p>
                        <p className="text-sm text-purple-600/70">
                          {analysis.jobPosition?.title || "General"} •{" "}
                          {new Date(analysis.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {analysis.status === "completed" ? (
                        <Badge
                          variant="outline"
                          className={`${
                            (analysis.matchPercentage || 0) >= 70
                              ? "bg-green-100 text-green-700 border-green-200"
                              : (analysis.matchPercentage || 0) >= 50
                              ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                              : "bg-red-100 text-red-700 border-red-200"
                          }`}
                        >
                          {analysis.matchPercentage || 0}%
                        </Badge>
                      ) : analysis.status === "processing" ? (
                        <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200">
                          Processing...
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200">
                          Failed
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
