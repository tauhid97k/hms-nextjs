import { client } from "@/lib/orpc";
import { notFound } from "next/navigation";
import { TemplateEditor } from "../../_components/template-editor";

type Params = Promise<{ id: string }>;

const EditTemplatePage = async ({ params }: { params: Params }) => {
  const { id } = await params;

  const template = await client.testTemplates.getOne(id).catch(() => null);

  if (!template) {
    notFound();
  }

  return <TemplateEditor template={template} />;
};

export default EditTemplatePage;
