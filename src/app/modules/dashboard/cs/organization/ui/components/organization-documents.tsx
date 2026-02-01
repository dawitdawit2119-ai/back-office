import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function OrganizationDocuments({ documents = [] }: any) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <h3 className="text-lg font-semibold">Documents</h3>
        <Button>Upload Document</Button>
      </div>

      {documents.length === 0 ? (
        <p className="text-muted-foreground">No documents uploaded</p>
      ) : (
        documents.map((doc: any) => (
          <div
            key={doc.id}
            className="flex items-center justify-between border rounded-lg p-3"
          >
            <div>
              <p className="font-medium">{doc.document_type}</p>
              <p className="text-xs text-muted-foreground">
                Uploaded {new Date(doc.created_at).toLocaleDateString()}
              </p>
            </div>

            <Badge>{doc.status ?? "pending"}</Badge>
          </div>
        ))
      )}
    </div>
  );
}
