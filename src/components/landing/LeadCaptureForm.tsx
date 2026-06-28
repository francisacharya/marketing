"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface CustomField {
  id: string;
  label: string;
  type: "text" | "email" | "tel" | "textarea" | "select" | "checkbox";
  placeholder?: string;
  required: boolean;
  options?: string[];
}

interface DynamicLeadCaptureFormProps {
  landingPageSlug: string;
  title?: string;
  description?: string;
  ctaText?: string;
  customFields?: CustomField[];
}

// Legacy static form fields (used when no customFields provided)
const DEFAULT_FIELDS: CustomField[] = [
  { id: "name", label: "Full Name", type: "text", placeholder: "Your full name", required: true },
  { id: "email", label: "Email", type: "email", placeholder: "you@company.com", required: false },
  { id: "phone", label: "Phone (Nepal)", type: "tel", placeholder: "98XXXXXXXX", required: false },
];

export function DynamicLeadCaptureForm({
  landingPageSlug,
  title = "Get Started Today",
  description = "Fill out the form below and our team will reach out within 24 hours.",
  ctaText = "Request a Free Consultation",
  customFields,
}: DynamicLeadCaptureFormProps) {
  const searchParams = useSearchParams();
  const fields = (customFields && customFields.length > 0) ? customFields : DEFAULT_FIELDS;

  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    Object.fromEntries(fields.map((f) => [f.id, f.type === "checkbox" ? false : ""]))
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function setValue(id: string, val: string | boolean) {
    setValues((v) => ({ ...v, [id]: val }));
    setErrors((e) => { const next = { ...e }; delete next[id]; return next; });
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    for (const field of fields) {
      const val = values[field.id];
      if (field.required && (!val || val === "")) {
        newErrors[field.id] = `${field.label} is required`;
      }
      if (field.type === "email" && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val))) {
        newErrors[field.id] = "Please enter a valid email address";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const params = new URLSearchParams(searchParams.toString());

      // Map known fields to lead schema, store rest in metadata
      const nameField = fields.find(f => f.type === "text" && f.id === "name") ?? fields.find(f => f.type === "text");
      const emailField = fields.find(f => f.type === "email");
      const phoneField = fields.find(f => f.type === "tel");

      const metadata: Record<string, string | boolean> = {};
      for (const field of fields) {
        if (field.id !== nameField?.id && field.id !== emailField?.id && field.id !== phoneField?.id) {
          metadata[field.label] = values[field.id];
        }
      }

      const body = {
        name: String(values[nameField?.id ?? "name"] ?? ""),
        email: emailField ? String(values[emailField.id] || "") || undefined : undefined,
        phone: phoneField ? String(values[phoneField.id] || "") || undefined : undefined,
        landingPageSlug,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
        utmSource: params.get("utm_source") ?? undefined,
        utmMedium: params.get("utm_medium") ?? undefined,
        utmCampaign: params.get("utm_campaign") ?? undefined,
        utmContent: params.get("utm_content") ?? undefined,
        utmTerm: params.get("utm_term") ?? undefined,
      };

      const response = await fetch("/api/leads/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error?.message ?? "Submission failed");
      }
      setIsSuccess(true);
      setValues(Object.fromEntries(fields.map((f) => [f.id, f.type === "checkbox" ? false : ""])));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSuccess) {
    return (
      <Card className="w-full max-w-md border-emerald-200 bg-emerald-50/50 shadow-xl dark:border-emerald-800 dark:bg-emerald-950/20">
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-600" />
          <h3 className="text-xl font-semibold text-emerald-900 dark:text-emerald-100">
            Thank You!
          </h3>
          <p className="text-sm text-emerald-700 dark:text-emerald-300">
            We&apos;ve received your information and will be in touch shortly.
          </p>
          <Button variant="outline" onClick={() => setIsSuccess(false)} className="mt-2">
            Submit Another
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field) => (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={`field-${field.id}`}>
                {field.label} {field.required && <span className="text-destructive">*</span>}
              </Label>

              {field.type === "textarea" ? (
                <textarea
                  id={`field-${field.id}`}
                  value={String(values[field.id] ?? "")}
                  onChange={(e) => setValue(field.id, e.target.value)}
                  placeholder={field.placeholder}
                  required={field.required}
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm resize-y"
                />
              ) : field.type === "select" ? (
                <select
                  id={`field-${field.id}`}
                  value={String(values[field.id] ?? "")}
                  onChange={(e) => setValue(field.id, e.target.value)}
                  required={field.required}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                >
                  <option value="">— Select —</option>
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : field.type === "checkbox" ? (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id={`field-${field.id}`}
                    checked={Boolean(values[field.id])}
                    onChange={(e) => setValue(field.id, e.target.checked)}
                    required={field.required}
                    className="h-4 w-4 rounded border border-input accent-primary"
                  />
                  <span className="text-sm text-muted-foreground">{field.placeholder || field.label}</span>
                </div>
              ) : (
                <Input
                  id={`field-${field.id}`}
                  type={field.type}
                  value={String(values[field.id] ?? "")}
                  onChange={(e) => setValue(field.id, e.target.value)}
                  placeholder={field.placeholder}
                  required={field.required}
                  aria-invalid={!!errors[field.id]}
                />
              )}

              {errors[field.id] && (
                <p className="text-sm text-destructive">{errors[field.id]}</p>
              )}
            </div>
          ))}

          {submitError && <p className="text-sm text-destructive">{submitError}</p>}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin mr-2 h-4 w-4" />
                Submitting...
              </>
            ) : (
              ctaText
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// Keep backward compat export
export { DynamicLeadCaptureForm as LeadCaptureForm };
