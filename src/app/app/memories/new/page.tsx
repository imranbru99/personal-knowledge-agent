import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { createMemory } from "@/server/library-actions";

const importance = [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: String(value) }));

export default function NewMemoryPage() {
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Memories" title="New memory" lede="Write the moment, not the whole project." />
      <ActionForm action={createMemory} submitLabel="Save memory">
        <Field name="title" label="Title" required />
        <TextArea name="content" label="What happened" required rows={10} />
        <Field name="source" label="Source" hint="A ride-along, an email, a weekly review." />
        <Field name="happenedOn" label="Happened on" type="date" required />
        <SelectField name="importance" label="Importance" required options={importance} defaultValue="3" />
      </ActionForm>
    </div>
  );
}
