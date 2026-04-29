"use client";

import { useEffect, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Briefcase, Plus, Pencil, ToggleLeft, ToggleRight } from "lucide-react";

export default function ManageJobsPage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const [jobs, setJobs] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<any | null>(null);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");

  const loadJobs = async () => {
    const res = await fetch(`${apiUrl}/api/job-positions`, {
      cache: "no-store",
    });
    if (res.ok) setJobs(await res.json());
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const clearForm = () => {
    setEditingJob(null);
    setTitle("");
    setCode("");
    setDescription("");
  };

  const openModal = (job?: any) => {
    if (job) {
      setEditingJob(job);
      setTitle(job.title);
      setCode(job.code);
      setDescription(job.description);
    } else {
      clearForm();
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    clearForm();
  };

  const saveJob = async () => {
    if (!title.trim() || !code.trim() || !description.trim()) {
      return;
    }

    const jobData = {
      title: title.trim(),
      code: code.trim(),
      description: description.trim(),
      ...(editingJob ? {} : { isActive: true }),
    };

    const res = await fetch(
      editingJob
        ? `${apiUrl}/api/job-positions/${editingJob.id}`
        : `${apiUrl}/api/job-positions`,
      {
        method: editingJob ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(jobData),
      }
    );

    if (res.ok) {
      closeModal();
      loadJobs();
    }
  };



  const toggleJob = async (job: any) => {
    const nextActive = !job.isActive;
    const previousState = jobs.map((item) => ({ ...item }));

    setJobs((prev) =>
      prev.map((item) =>
        item.id === job.id ? { ...item, isActive: nextActive } : item,
      ),
    );

    const res = await fetch(`${apiUrl}/api/job-positions/${job.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });

    if (!res.ok) {
      setJobs(previousState);
      return;
    }

    const updated = await res.json();
    setJobs((prev) =>
      prev.map((item) =>
        item.id === updated.id ? { ...item, isActive: updated.isActive } : item,
      ),
    );
  };

  return (
    <>
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[525px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-purple-600" />
              {editingJob ? "Edit Job" : "Add Job"}
            </DialogTitle>
            <DialogDescription>
              {editingJob ? "Update job details" : "Isi job title, kode, dan jobdesk."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Job title"
            />
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code"
            />
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Job desk"
              className="min-h-[100px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button onClick={saveJob}>
              {editingJob ? (
                <Pencil className="mr-2 h-4 w-4" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              {editingJob ? "Update Job" : "Add Job"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="h-full overflow-auto bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50 p-6">
        <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Manage Jobs</h1>
            <p className="text-purple-600/70">
              Tambah, edit, dan aktif/nonaktifkan job positions.
            </p>
          </div>

          <Button onClick={() => openModal()}>
            <Plus className="mr-2 h-4 w-4" />
            Add Job
          </Button>
        </div>

        <div className="grid gap-4">
          {jobs.map((job) => (
            <Card
              key={job.id}
              className="bg-white/75 backdrop-blur-sm border-purple-100 shadow-lg"
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-purple-900">{job.title}</h3>
                      <Badge
                        variant="outline"
                        className="bg-purple-100 text-purple-700 border-purple-200"
                      >
                        {job.code}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={job.isActive ? "bg-green-100 text-green-700 border-green-200" : "bg-gray-100 text-gray-500 border-gray-200"}
                      >
                        {job.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-purple-700/80">{job.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => openModal(job)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleJob(job)}
                      className={job.isActive ? "border-green-200 bg-green-100 text-green-700 hover:bg-green-200" : "bg-white text-gray-500 hover:bg-gray-100"}
                    >
                      {job.isActive ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      </div>
    </>
  );
}
