import { type ClimbDto, useDeleteMedia, useGetClimbMedia } from '@allez/api-client';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { MEDIA_QUERY, MediaView } from '../../components/MediaView';
import { Button, Checkbox, ConfirmButton, ErrorNotice, Field, Input, QueryView } from '../../components/ui';
import { formatPercent } from '../../lib/climbing';
import { ACCEPTED_TYPES, checkFile, uploadMedia } from '../../lib/upload';

export function ClimbMedia({ climb }: { climb: ClimbDto }) {
  const media = useGetClimbMedia(climb.id, { query: MEDIA_QUERY });
  return (
    <div className="border-line mt-4 grid gap-4 border-t pt-4">
      <QueryView query={media}>
        {(items) =>
          items.length === 0 ? (
            <p className="text-muted">No beta yet. Upload a photo or video of this climb.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <li key={item.id} className="grid content-start gap-2">
                  <MediaView url={item.url} contentType={item.contentType} />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted">
                      {item.isPublic && climb.problemId ? 'Shared on the problem page' : 'Only you can see this'}
                    </span>
                    <DeleteMedia id={item.id} />
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      <UploadForm climb={climb} />
    </div>
  );
}

function DeleteMedia({ id }: { id: string }) {
  const remove = useDeleteMedia();
  return (
    <ConfirmButton
      label="Delete"
      title="Delete this beta?"
      body="The file is removed for everyone. This cannot be undone."
      action={{ ...remove, mutate: () => remove.mutate({ id }) }}
    />
  );
}

function UploadForm({ climb }: { climb: ClimbDto }) {
  const [progress, setProgress] = useState(0);
  const upload = useMutation({
    mutationFn: ({ file, isPublic }: { file: File; isPublic: boolean }) => {
      const problem = checkFile(file);
      if (problem) throw new Error(problem);
      setProgress(0);
      return uploadMedia(climb.id, file, isPublic, setProgress);
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    upload.mutate(
      { file: form.get('file') as File, isPublic: form.has('isPublic') },
      { onSuccess: () => element.reset() },
    );
  }

  return (
    <form onSubmit={submit} className="grid justify-items-start gap-3">
      <Field label="Add a photo or video" hint="Images up to 10 MB, videos up to 100 MB.">
        <Input name="file" type="file" accept={ACCEPTED_TYPES} required disabled={upload.isPending} />
      </Field>
      {climb.problemId && <Checkbox name="isPublic" label="Share it with other climbers on the problem page" />}
      <ErrorNotice error={upload.error} />
      {upload.isPending && (
        <p role="status" className="flex items-center gap-3">
          <progress value={progress} className="accent-brand" />
          {progress < 1 ? formatPercent(progress) : 'Checking the file'}
        </p>
      )}
      <Button type="submit" variant="secondary" pending={upload.isPending}>
        Upload
      </Button>
    </form>
  );
}
