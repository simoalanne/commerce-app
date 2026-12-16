import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AsyncBoundary } from "@/components/async-boundary.tsx";
import { EntityFormDialog } from "@/components/entity-form-dialog.tsx";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { adminApi } from "@/lib/admin-api.ts";

import { LegalDocumentForm } from "./legal-document-form.tsx";
import { type LegalDocumentKey, legalDocuments } from "./legal-documents.ts";

export function LegalDocumentsPage() {
  return (
    <div className="flex flex-col gap-4 px-4 pb-6 lg:px-6">
      <p className="text-sm text-muted-foreground">
        These documents <strong className="font-semibold">must exist</strong> for the store to
        operate in a legally compliant way. More documents may be added later, but these are the
        minimum required.
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {legalDocuments.map(({ key, ...document }) => (
          <LegalDocumentCard key={key} documentKey={key} {...document} />
        ))}
      </div>
    </div>
  );
}

function LegalDocumentCard({
  documentKey,
  title,
  description,
}: {
  documentKey: LegalDocumentKey;
  title: string;
  description: string;
}) {
  const [editorOpen, setEditorOpen] = useState(false);
  const { data: document, isLoading } = useQuery(
    adminApi.legalDocuments.get.queryOptions({
      request: { query: { key: documentKey } },
      select: (response) => response.body,
    }),
  );

  return (
    <Card className="justify-between">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Status
          </p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : document ? (
            <Badge variant="outline" className="text-success">
              Created
            </Badge>
          ) : (
            <Badge variant="outline" className="text-warning">
              Not created
            </Badge>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Current title
          </p>
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading..." : document?.title || "No content yet."}
          </p>
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full" onClick={() => setEditorOpen(true)}>
          {document ? "Edit document" : "Create document"}
        </Button>
      </CardFooter>

      <EntityFormDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        title={title}
        description="Edit the title and content of this document."
        contentClassName="sm:max-w-4xl"
      >
        <AsyncBoundary>
          <LegalDocumentForm
            documentKey={documentKey}
            title={title}
            onSuccess={() => setEditorOpen(false)}
          />
        </AsyncBoundary>
      </EntityFormDialog>
    </Card>
  );
}
