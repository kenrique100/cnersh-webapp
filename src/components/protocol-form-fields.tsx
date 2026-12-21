"use client";

import React from "react";
import { FileTextIcon, LinkIcon, XIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { uploadFile } from "@/lib/uploadthing-client";
import { PROTOCOL_SUBMISSION } from "@/lib/upload-policy";

export interface ProtocolDocument {
    url: string;
    name: string;
    fileId?: string;
}

interface BaseFieldProps {
    id: string;
    label: string;
    required?: boolean;
    hint?: string;
    error?: string;
}

function FieldShell({
                        id,
                        label,
                        required,
                        hint,
                        error,
                        children,
                    }: BaseFieldProps & { children: React.ReactNode }) {
    const descriptionId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor={id} className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {label}
                </label>
                {required && (
                    <span className="text-xs font-medium text-red-700 dark:text-red-300">
            Required
          </span>
                )}
            </div>
            {children}
            {hint && (
                <p id={descriptionId} className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                    {hint}
                </p>
            )}
            {error && (
                <p id={errorId} role="alert" className="text-sm text-red-700 dark:text-red-300">
                    {error}
                </p>
            )}
        </div>
    );
}

export function ProtocolTextField({
                                      id,
                                      label,
                                      value,
                                      onChange,
                                      required,
                                      hint,
                                      error,
                                      type = "text",
                                      placeholder,
                                      min,
                                      max,
                                  }: BaseFieldProps & {
    value: string;
    onChange: (value: string) => void;
    type?: React.HTMLInputTypeAttribute;
    placeholder?: string;
    min?: string | number;
    max?: string | number;
}) {
    return (
        <FieldShell id={id} label={label} required={required} hint={hint} error={error}>
            <Input
                id={id}
                name={id}
                type={type}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                min={min}
                max={max}
                required={required}
                aria-invalid={Boolean(error)}
                aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""]
                    .filter(Boolean)
                    .join(" ") || undefined}
                data-testid={`input-${id}`}
                className="min-h-11"
            />
        </FieldShell>
    );
}

export function ProtocolTextArea({
                                     id,
                                     label,
                                     value,
                                     onChange,
                                     required,
                                     hint,
                                     error,
                                     placeholder,
                                     rows = 5,
                                 }: BaseFieldProps & {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
}) {
    return (
        <FieldShell id={id} label={label} required={required} hint={hint} error={error}>
            <Textarea
                id={id}
                name={id}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                rows={rows}
                required={required}
                aria-invalid={Boolean(error)}
                aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""]
                    .filter(Boolean)
                    .join(" ") || undefined}
                data-testid={`textarea-${id}`}
                className="min-h-28 resize-y"
            />
        </FieldShell>
    );
}

export function ProtocolSelectField({
                                        id,
                                        label,
                                        value,
                                        onChange,
                                        required,
                                        hint,
                                        error,
                                        options,
                                        placeholder = "Select an option",
                                    }: BaseFieldProps & {
    value: string;
    onChange: (value: string) => void;
    options: Array<{ value: string; label: string }>;
    placeholder?: string;
}) {
    return (
        <FieldShell id={id} label={label} required={required} hint={hint} error={error}>
            <select
                id={id}
                name={id}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                required={required}
                aria-invalid={Boolean(error)}
                aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""]
                    .filter(Boolean)
                    .join(" ") || undefined}
                data-testid={`select-${id}`}
                className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 shadow-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
            >
                <option value="">{placeholder}</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </FieldShell>
    );
}

export function ProtocolDocumentField({
                                          id,
                                          label,
                                          value,
                                          onChange,
                                          required,
                                          hint,
                                          error,
                                      }: BaseFieldProps & {
    value: ProtocolDocument;
    onChange: (value: ProtocolDocument) => void;
}) {
    const [uploading, setUploading] = React.useState(false);
    const [uploadError, setUploadError] = React.useState<string | null>(null);
    const inputId = `${id}-file`;

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setUploadError(null);
        try {
            const uploaded = await uploadFile(file, { purpose: PROTOCOL_SUBMISSION });
            onChange({
                url: uploaded.url,
                name: uploaded.name,
                fileId: uploaded.fileId,
            });
        } catch (uploadFailure) {
            setUploadError(uploadFailure instanceof Error ? uploadFailure.message : "Upload failed. Please try again.");
        } finally {
            setUploading(false);
            event.target.value = "";
        }
    };

    const removeDocument = () => {
        onChange({ url: "", name: "", fileId: undefined });
        setUploadError(null);
    };

    return (
        <FieldShell id={inputId} label={label} required={required} hint={hint} error={error || uploadError || undefined}>
            <div className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900/60">
                <div className="flex flex-wrap items-center gap-3">
                    <Input
                        id={inputId}
                        name={inputId}
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={(event) => void handleFileChange(event)}
                        disabled={uploading}
                        aria-invalid={Boolean(error || uploadError)}
                        className="min-h-11 flex-1"
                        data-testid={`input-${id}-file`}
                    />
                    {uploading && <span role="status" className="text-sm text-blue-700 dark:text-blue-300">Uploading…</span>}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    PDF documents are uploaded to UploadThing. Current provider/account file-size limits still apply.
                </p>
                <div className="flex items-center gap-3" aria-hidden="true">
                    <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                    <span className="text-xs font-medium uppercase tracking-wide text-gray-400">or add a URL</span>
                    <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                </div>
                <div className="relative">
                    <LinkIcon className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" aria-hidden="true" />
                    <Input
                        id={id}
                        name={id}
                        type="url"
                        value={value.url}
                        onChange={(event) => onChange({ url: event.target.value, name: value.name || "Linked document", fileId: undefined })}
                        placeholder="https://example.org/document.pdf"
                        required={required && !value.url}
                        aria-invalid={Boolean(error)}
                        aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined}
                        data-testid={`input-${id}`}
                        className="min-h-11 pl-9 pr-10"
                    />
                </div>
                {value.url && (
                    <div className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-900 dark:border-green-900 dark:bg-green-950/30 dark:text-green-100">
                        <span className="flex min-w-0 items-center gap-2">
                            <FileTextIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="truncate">{value.name || value.url}</span>
                        </span>
                        <button type="button" onClick={removeDocument} aria-label={`Remove ${label}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md hover:bg-green-100 dark:hover:bg-green-900" data-testid={`button-remove-${id}`}>
                            <XIcon className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>
        </FieldShell>
    );
}
