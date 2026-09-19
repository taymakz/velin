import { Document, Page, View } from "@workspace/ui/lib/pdf-primitives"
import { PdfcnThemeProvider } from "@workspace/ui/components/pdf/theme-provider"
import { Text } from "@workspace/ui/components/pdf/text/text"
import { DataTable } from "@workspace/ui/components/pdf/data-table/data-table"
import { PageFooter } from "@workspace/ui/components/pdf/page-footer/page-footer"

export interface BackupPdfColumn {
  key: string
  label: string
}

export interface BackupPdfSection {
  heading: string | null
  columns: BackupPdfColumn[]
  rows: Record<string, string>[]
}

export interface BackupPdfPayload {
  title: string
  subtitle: string
  columns: BackupPdfColumn[]
  rows: Record<string, string>[]
  sections?: BackupPdfSection[]
}

/** Persian backup report - rendered to PDF by the export-pdf route with
    pdfcn (Takumi) components. Vazirmatn is registered as the document
    font so Persian text shapes correctly. Multi-dataset exports render one
    table per section. */
export function BackupPdfDocument({ payload }: { payload: BackupPdfPayload }) {
  const sections: BackupPdfSection[] =
    payload.sections && payload.sections.length > 0
      ? payload.sections
      : [{ heading: null, columns: payload.columns, rows: payload.rows }]
  const totalRows = sections.reduce((sum, s) => sum + s.rows.length, 0)

  return (
    <Document title={payload.title}>
      <Page
        size="A4"
        style={{
          direction: "rtl",
          fontFamily: "Vazirmatn, sans-serif",
          padding: 48,
        }}
      >
        <PdfcnThemeProvider>
          <View style={{ marginBottom: 8 }}>
            <Text
              variant="xl"
              noMargin
              weight="bold"
              align="right"
              style={{ fontFamily: "Vazirmatn, sans-serif" }}
            >
              {payload.title}
            </Text>
            <Text
              variant="xs"
              noMargin
              color="mutedForeground"
              align="right"
              style={{ fontFamily: "Vazirmatn, sans-serif" }}
            >
              {payload.subtitle}
            </Text>
          </View>
          {sections.map((section, i) => (
            // eslint-disable-next-line react-doctor/no-array-index-as-key -- sections have no id; static payload never reorders
            <View key={i} style={{ marginBottom: 16 }}>
              {section.heading ? (
                <Text
                  variant="lg"
                  weight="bold"
                  align="right"
                  style={{ fontFamily: "Vazirmatn, sans-serif" }}
                >
                  {section.heading}
                </Text>
              ) : null}
              <DataTable
                columns={section.columns.map((c) => ({
                  key: c.key,
                  header: c.label,
                  align: "right" as const,
                }))}
                data={section.rows}
                variant="grid"
                stripe
                size="compact"
              />
            </View>
          ))}
          <PageFooter
            leftText="ولین - گزارش خودکار"
            rightText={`${totalRows} ردیف`}
          />
        </PdfcnThemeProvider>
      </Page>
    </Document>
  )
}

/** Element factory for the route handler (route.ts cannot contain JSX). */
// eslint-disable-next-line react-doctor/only-export-components -- factory required: route handlers cannot contain JSX
export function buildBackupPdfElement(payload: BackupPdfPayload) {
  return <BackupPdfDocument payload={payload} />
}
