"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { FileText, Plus, Save, Pencil, Trash2 } from "lucide-react";

type Policy = {
  id: string;
  title: string;
  category: string;
  content: string;
  effectiveDate: string;
};

const categoryColors: Record<string, string> = {
  Leave: "bg-blue-100 text-blue-700 border-blue-200",
  "Work Arrangements": "bg-purple-100 text-purple-700 border-purple-200",
  Benefits: "bg-green-100 text-green-700 border-green-200",
  Performance: "bg-orange-100 text-orange-700 border-orange-200",
};

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [content, setContent] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");

  const fetchPolicies = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/policies", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setPolicies(data);
      } else {
        setStatusText(data?.error || "Failed to load policies");
      }
    } catch {
      setStatusText("Failed to load policies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const clearForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("General");
    setContent("");
    setEffectiveDate("");
  };

  const openModal = (policy?: Policy) => {
    if (policy) {
      setEditingId(policy.id);
      setTitle(policy.title);
      setCategory(policy.category);
      setContent(policy.content);
      setEffectiveDate(
        policy.effectiveDate ? policy.effectiveDate.slice(0, 10) : "",
      );
    } else {
      clearForm();
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    clearForm();
  };

  const savePolicy = async () => {
    if (!title.trim() || !category.trim() || !content.trim()) {
      setStatusText("Title, category, and content are required");
      return;
    }

    setSaving(true);
    setStatusText("");
    try {
      const payload = {
        id: editingId,
        title: title.trim(),
        category: category.trim(),
        content: content.trim(),
        effectiveDate: effectiveDate || undefined,
      };

      const res = await fetch("/api/policies", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusText(data?.error || "Failed to save policy");
        return;
      }

      setStatusText(editingId ? "Policy updated" : "Policy added");
      closeModal();
      await fetchPolicies();
    } catch {
      setStatusText("Failed to save policy");
    } finally {
      setSaving(false);
    }
  };

  const deletePolicy = async (id: string) => {
    setSaving(true);
    setStatusText("");
    try {
      const res = await fetch("/api/policies", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusText(data?.error || "Failed to delete policy");
        return;
      }

      setStatusText("Policy deleted");
      await fetchPolicies();
    } catch {
      setStatusText("Failed to delete policy");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-violet-50/50 via-purple-50/50 to-fuchsia-50/50 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold gradient-text">HR Policies</h1>
            <p className="text-purple-600/70">
              Browse and manage policy documents for employees and chatbot
              context.
            </p>
          </div>

          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => openModal()}>
                <Plus className="mr-2 h-4 w-4" />
                Add Policy
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[525px]">
              <DialogHeader>
                <DialogTitle>
                  {editingId ? "Update Policy" : "Add Policy"}
                </DialogTitle>
                <DialogDescription>
                  Saved policies are used by the chatbot for policy-related
                  questions.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Policy title"
                />
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category (e.g. Leave)"
                />
                <Input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                />
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Policy content"
                  className="min-h-[120px]"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={closeModal}>
                  Cancel
                </Button>
                <Button onClick={savePolicy} disabled={saving}>
                  {editingId ? (
                    <Save className="mr-2 h-4 w-4" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Policy"
                      : "Add Policy"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {statusText && (
          <div className="rounded-lg border border-purple-100 bg-purple-50 p-4">
            <p className="text-sm text-purple-700">{statusText}</p>
          </div>
        )}

        <div className="grid gap-4">
          {loading ? (
            <Card className="bg-white/70 border-purple-100">
              <CardContent className="p-4 text-purple-700">
                Loading policies...
              </CardContent>
            </Card>
          ) : policies.length === 0 ? (
            <Card className="bg-white/70 border-purple-100">
              <CardContent className="p-4 text-purple-700">
                No policies yet.
              </CardContent>
            </Card>
          ) : (
            policies.map((policy) => (
              <Card
                key={policy.id}
                className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 flex items-center justify-center shadow-md">
                        <FileText className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <CardTitle className="text-purple-900">
                          {policy.title}
                        </CardTitle>
                        <div className="mt-1 flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={
                              categoryColors[policy.category] || "bg-gray-100"
                            }
                          >
                            {policy.category}
                          </Badge>
                          <span className="text-xs text-purple-500">
                            Effective{" "}
                            {new Date(policy.effectiveDate)
                              .toISOString()
                              .slice(0, 10)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openModal(policy)}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-red-200 text-red-600 hover:bg-red-50"
                        onClick={() => deletePolicy(policy.id)}
                        disabled={saving}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Hapus
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-purple-700/80 leading-relaxed">
                    {policy.content}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
