"use client"

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
  type FileUploadHelpers,
} from "@workspace/ui/components/file-upload"
import { toastManager } from "@workspace/ui/components/toast"

import {
  isSvgFile,
  MAX_SVG_BYTES,
  SVG_ACCEPT,
  type SvgAsset,
} from "./svg-asset"

/**
 * The "upload" for a local registry: read the SVG and hand back a data URL.
 * `FileReader` reports real read progress, so the attachment's bar reflects the
 * actual work rather than a timer.
 */
function readSvgToDataUrl(
  file: File,
  helpers: FileUploadHelpers,
  readErrorMessage: string
) {
  const reader = new FileReader()
  reader.onprogress = (event) => {
    if (event.lengthComputable && event.total > 0) {
      helpers.onProgress((event.loaded / event.total) * 100)
    }
  }
  reader.onload = () => {
    helpers.onSuccess({
      dataUrl: String(reader.result),
      name: file.name,
      size: file.size,
    } satisfies SvgAsset)
  }
  reader.onerror = () => helpers.onError(readErrorMessage)
  reader.readAsDataURL(file)
}

/**
 * One SVG upload field, as the brand and the category form both need it: a
 * single-file dropzone backed by the shared `FileUpload`, seeded with the row
 * being edited, reporting the stored data URL upward and a cleared list back.
 */
export function SvgUploadField({
  label,
  description,
  invalidMessage,
  readErrorMessage = "خواندن فایل ناموفق بود.",
  defaultValue,
  onUploaded,
  onCleared,
}: {
  label: string
  description: string
  /** Shown when the picked file is not an SVG. */
  invalidMessage: string
  readErrorMessage?: string
  /** Seeds the uncontrolled upload list per open. */
  defaultValue?: File[]
  onUploaded: (asset: SvgAsset) => void
  onCleared: () => void
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <FileUpload
        accept={SVG_ACCEPT}
        maxFiles={1}
        maxSize={MAX_SVG_BYTES}
        defaultStatus="done"
        defaultValue={defaultValue}
        onValidate={(file) => (isSvgFile(file) ? null : invalidMessage)}
        onReject={(_file, message) =>
          toastManager.add({ title: message, type: "error" })
        }
        onUpload={(file, helpers) =>
          readSvgToDataUrl(file, helpers, readErrorMessage)
        }
        onUploaded={(_file, result) => onUploaded(result as SvgAsset)}
        onValueChange={(files) => {
          if (files.length === 0) onCleared()
        }}
      >
        <FileUploadDropzone />
        <FileUploadList />
      </FileUpload>
      <FieldDescription>{description}</FieldDescription>
    </Field>
  )
}
