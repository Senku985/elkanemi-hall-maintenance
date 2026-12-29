"use client";

import { useActionState, useState } from "react";

import { createRequest } from "@/actions/requests";
import { Button, FormMessage, SelectField, TextArea, TextField } from "@/components/ui";
import { CATEGORY_LABELS } from "@/lib/requests";
import type { FormState } from "@/lib/validation";
import { PhotoField } from "./photo-field";

export function RequestForm({ defaultLocation }: { defaultLocation: string }) {
  // Kept outside the form's own fields so it survives when the form resets.
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [state, action, pending] = useActionState((previous: FormState, formData: FormData) => {
    if (photo) formData.set("photo", photo);
    return createRequest(previous, formData);
  }, {});
  const { values, errors } = state;

  return (
    <form action={action} className="space-y-5">
      <FormMessage>{state.message}</FormMessage>
      <SelectField
        // The key makes the choice stick when the form comes back with errors.
        key={values?.category}
        label="Category"
        name="category"
        required
        defaultValue={values?.category ?? ""}
        errors={errors?.category}
      >
        <option value="" disabled>
          Choose one
        </option>
        {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <TextField
        label="What's wrong?"
        name="title"
        hint="A few words, such as “Tap won't stop running”."
        required
        minLength={3}
        maxLength={80}
        defaultValue={values?.title}
        errors={errors?.title}
      />
      <TextField
        label="Where is it?"
        name="location"
        hint="Change this if it isn't in your room."
        required
        minLength={2}
        maxLength={80}
        defaultValue={values?.location ?? defaultLocation}
        errors={errors?.location}
      />
      <TextArea
        label="Details"
        name="description"
        hint="When it started, and anything the worker should know."
        rows={5}
        required
        minLength={10}
        maxLength={1000}
        defaultValue={values?.description}
        errors={errors?.description}
      />
      <PhotoField
        photo={photo}
        onChange={setPhoto}
        busy={photoBusy}
        onBusyChange={setPhotoBusy}
        serverError={errors?.photo?.[0]}
      />
      <Button disabled={pending || photoBusy} className="w-full">
        {pending ? "Sending…" : "Send request"}
      </Button>
    </form>
  );
}
