"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Upload,
  FileText,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  Check,
  Trash2,
} from "lucide-react";

export default function JobMatchingPage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

  const [file, setFile] = useState<File | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [selectedJobs, setSelectedJobs] = useState<any[]>([]);
  const [showJobDropdown, setShowJobDropdown] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const jobDropdownRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/job-positions/active`);
        if (!res.ok) {
          throw new Error(`Failed to fetch jobs: ${res.status}`);
        }
        const data = await res.json();
        setJobs(data);
        if (data.length > 0) {
          setSelectedJobs(data.slice(0, 1));
        } else {
          setSelectedJobs([]);
        }
      } catch (error) {
        console.error("Error fetching jobs:", error);
        setJobs([]);
        setSelectedJobs([]);
        setStatusText("Failed to load job positions. Please try again.");
      }
    };
    fetchJobs();
  }, [apiUrl]);

  useEffect(() => {
    // Clear analysis results when job selection changes
    setAnalysisResult(null);
    setStatusText("");
    setRecommendations([]);
  }, [selectedJobs]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!showJobDropdown) return;
      const target = event.target as Node;
      if (jobDropdownRef.current && !jobDropdownRef.current.contains(target)) {
        setShowJobDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showJobDropdown]);

  const selectedJobLabel = useMemo(() => {
    if (selectedJobs.length === 0) return "No job selected";
    if (selectedJobs.length === 1)
      return `${selectedJobs[0].title} (${selectedJobs[0].code})`;
    return `${selectedJobs.length} jobs selected`;
  }, [selectedJobs]);

  const parseAnalysisResult = (result: any) => {
    if (!result) return null;
    if (!result.analysisResult) return result;
    try {
      const parsed = JSON.parse(result.analysisResult);
      return parsed.jobMatches ? parsed : { ...parsed, jobMatches: [] };
    } catch (error) {
      console.error("Failed to parse analysis result:", error);
      return { jobMatches: [] };
    }
  };

  const parsedAnalysisResult = parseAnalysisResult(analysisResult);

  const handleUpload = async () => {
    if (!file) return;

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      setStatusText("File size too large. Maximum size is 10MB.");
      return;
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      setStatusText("Invalid file type. Please upload PDF, DOC, or DOCX files.");
      return;
    }

    setLoading(true);
    setStatusText("Analyzing CV...");
    setAnalysisResult(null);
    setRecommendations([]);
    setRecommendationsLoading(true);
    try {

      const formData = new FormData();
      formData.append("cv", file);

      if (selectedJobs.length > 0) {
        formData.append(
          "jobPositionId",
          selectedJobs.map((job) => job.id).join(","),
        );
      }

      const res = await fetch(`${apiUrl}/api/cv-analysis/upload`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        const errorMessage = error.error || "Analysis failed";
        console.error("Analysis request failed:", res.status, errorMessage);
        setStatusText(errorMessage);
        setLoading(false);
        setRecommendationsLoading(false);
        return;
      }

      const data = await res.json();

      setAnalysisResult(data);
      setStatusText("Analysis completed");

      // Set recommendations based on analysis results
      const parsed = parseAnalysisResult(data);
      setRecommendations(parsed?.jobMatches || []);
    } catch (error) {
      console.error("Upload error:", error);
      setStatusText(`Analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`);
      setRecommendations([]);
      setRecommendationsLoading(false);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    if (!file) {
      console.warn("No file available for recommendations");
      setRecommendationsLoading(false);
      return;
    }

    const allActiveJobIds = jobs.map((job) => job.id).filter(Boolean);
    if (allActiveJobIds.length === 0) {
      console.warn("No active jobs available for recommendations");
      setRecommendations([]);
      setRecommendationsLoading(false);
      return;
    }

    try {
  
      const formData = new FormData();
      formData.append("cv", file);
      formData.append("jobPositionId", allActiveJobIds.join(","));

      const res = await fetch(`${apiUrl}/api/cv-analysis/upload`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Recommendations request failed:", res.status, errorText);
        setRecommendationsLoading(false);
        return;
      }

      const data = await res.json();


      const parsed = parseAnalysisResult(data);
      const jobMatches = parsed?.jobMatches || [];

      setRecommendations(jobMatches);

    } catch (error) {
      console.error("Recommendations error:", error);
    } finally {
      setRecommendationsLoading(false);
    }
  };

  // Helper component untuk menampilkan job recommendations
  const JobRecommendationsSection = () => (
    <div className="mt-6">
      <h2 className="text-xl font-bold text-purple-900 mb-4">
        Job Recommendations
      </h2>
      {recommendationsLoading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          <span className="ml-2 text-sm text-purple-600">
            Loading recommendations...
          </span>
        </div>
      ) : (
        <div className="rounded-xl border border-purple-100 bg-white/70 p-4">
          {recommendations.length === 0 ? (
            <p className="text-center text-purple-500">
              No job recommendations available. Try uploading a CV with more
              details.
            </p>
          ) : (
            <div>
              {recommendations
                .sort(
                  (a: any, b: any) =>
                    (b.matchPercentage || 0) - (a.matchPercentage || 0),
                )
                .slice(0, 2)
                .map((item: any, index: number) => (
                  <div
                    key={item.jobPositionId || item.title}
                    className="mb-3 last:mb-0"
                  >
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <div className="flex h-8 w-8 items-center justify-center rounded bg-purple-100 text-purple-600">
                          {index + 1}
                        </div>
                      </div>
                      <div>
                        <p className="font-medium text-purple-900">
                          {item.title || item.jobTitle || "Job"}
                        </p>
                        {item.code && (
                          <p className="text-xs text-purple-600/70">
                            {item.code}
                          </p>
                        )}
                        <Badge
                          className="mt-1 bg-purple-100 text-purple-800 border-purple-200"
                          variant="outline"
                        >
                          {item.matchPercentage ?? 0}% Match
                        </Badge>
                        <p className="mt-1 text-sm text-purple-600/80">
                          {item.reasoning ||
                            item.reason ||
                            "No reasoning available."}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Helper component untuk menampilkan job matches dari analysis result
  const JobMatchesSection = () => (
    <div className="rounded-2xl border border-green-100 bg-green-50/70 p-4 space-y-3">
      <p className="font-semibold text-green-800">
        Processed:{" "}
        {parsedAnalysisResult?.candidateName ||
          analysisResult?.candidateName ||
          "Unknown Candidate"}
      </p>
      <div className="space-y-2">
        {(parsedAnalysisResult?.jobMatches || [])
          .slice(0, 12)
          .map((item: any) => (
            <div
              key={item.jobPositionId || item.title}
              className="rounded-xl border border-green-100 bg-white/70 p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-green-900">
                    {item.title || item.jobTitle || "Job"}
                  </p>
                  {item.code && (
                    <p className="text-xs text-green-700/70">{item.code}</p>
                  )}
                </div>
                <Badge
                  className="bg-green-100 text-green-700 border-green-200"
                  variant="outline"
                >
                  {item.matchPercentage ?? 0}%
                </Badge>
              </div>
              <p className="mt-2 text-sm text-green-700/80">
                {item.reasoning || item.reason || "No reasoning available."}
              </p>
            </div>
          ))}
      </div>
    </div>
  );

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50 p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Job Matching</h1>
          <p className="text-purple-600/70">
            Upload CV File dan jalankan analisis match otomatis.
          </p>
        </div>

        <Card className="bg-white/75 backdrop-blur-sm border-purple-100 shadow-xl">
          <CardHeader>
            <CardTitle className="text-purple-900">Upload CV File</CardTitle>
            <CardDescription className="text-purple-600/70">
              Upload file dan jalankan analisis match otomatis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Job Selection Dropdown */}
            <div className="space-y-2 relative" ref={jobDropdownRef}>
              <label className="text-sm font-medium text-purple-900">
                Selected Job
              </label>
              <button
                type="button"
                onClick={() => setShowJobDropdown((prev) => !prev)}
                aria-expanded={showJobDropdown}
                aria-haspopup="listbox"
                aria-label="Select job positions"
                className="flex w-full items-center justify-between rounded-md border border-purple-200 bg-white/70 px-3 py-2 text-left text-sm text-purple-900 hover:bg-white"
              >
                <span>{selectedJobLabel}</span>
                <ChevronDown className="h-4 w-4 text-purple-600" />
              </button>

              {showJobDropdown && (
                <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-purple-100 bg-white shadow-xl" role="listbox">
                  <div className="max-h-64 overflow-auto p-2">
                    {jobs.map((job) => {
                      const checked = selectedJobs.some(
                        (selected) => selected.id === job.id,
                      );
                      return (
                        <button
                          key={job.id}
                          type="button"
                          role="option"
                          aria-selected={checked}
                          onClick={() => {
                            setSelectedJobs((prev) =>
                              checked
                                ? prev.filter(
                                    (selected) => selected.id !== job.id,
                                  )
                                : [...prev, job],
                            );
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-purple-50"
                        >
                          <span
                            className={
                              "flex h-5 w-5 items-center justify-center rounded border " +
                              (checked
                                ? "border-purple-600 bg-purple-600 text-white"
                                : "border-gray-300 bg-white")
                            }
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <span className="text-sm text-purple-900">
                            {job.title} ({job.code})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* File Upload Area */}
            <div className="rounded-2xl border border-dashed border-purple-200 bg-purple-50/60 p-8 text-center">
              <Upload className="mx-auto mb-3 h-10 w-10 text-purple-600" />
              <p className="font-medium text-purple-900">Upload CV File</p>
              <p className="text-sm text-purple-600/70">
                Format yang didukung: PDF, DOC, DOCX
              </p>
              <div className="flex flex-col items-center mt-4">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.doc,.docx"
                  className="mb-2 max-w-sm w-full"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0] || null;
                    if (selectedFile) {
                      const maxSize = 10 * 1024 * 1024; // 10MB
                      if (selectedFile.size > maxSize) {
                        setStatusText("File size too large. Maximum size is 10MB.");
                        e.target.value = "";
                        return;
                      }
                      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
                      if (!allowedTypes.includes(selectedFile.type)) {
                        setStatusText("Invalid file type. Please upload PDF, DOC, or DOCX files.");
                        e.target.value = "";
                        return;
                      }
                    }
                    setFile(selectedFile);
                    setStatusText("");
                  }}
                />
                {file && (
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setAnalysisResult(null);
                      setStatusText("");
                      setRecommendations([]);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                    className="text-sm text-purple-600 hover:text-purple-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Analyze Button */}
            <div className="flex justify-end">
              <Button
                onClick={handleUpload}
                disabled={!file || loading || selectedJobs.length === 0}
                className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                {loading ? "Analyzing..." : "Analyze CV"}
              </Button>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="rounded-2xl border border-purple-100 bg-purple-50/70 p-4 text-center">
                <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600" />
                <p className="font-medium text-purple-900">{statusText}</p>
              </div>
            )}

            {!loading && statusText && !parsedAnalysisResult && (
              <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-center">
                <p className="font-medium text-amber-800">{statusText}</p>
              </div>
            )}

            {/* Results Section */}
            {!loading && parsedAnalysisResult && (
              <>
                <JobMatchesSection />
                <JobRecommendationsSection />
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white/75 backdrop-blur-sm border-purple-100 shadow-xl">
          <CardHeader>
            <CardTitle className="text-purple-900">What AI reads</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-white/70 p-4 border border-purple-100">
              <FileText className="mb-2 h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-purple-900">Experience</h3>
              <p className="text-sm text-purple-600/70">
                Work history, roles, achievements, and tenure.
              </p>
            </div>
            <div className="rounded-xl bg-white/70 p-4 border border-purple-100">
              <ShieldCheck className="mb-2 h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-purple-900">Skills</h3>
              <p className="text-sm text-purple-600/70">
                Technical and soft skills extracted from the CV.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
