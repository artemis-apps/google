import type { ProviderInput } from '@ismou-workspace/app-server';
import { HTTPException } from 'hono/http-exception';
import type { z } from 'zod';

/**
 * What a consumer sent (a list's parameters, a body), validated with the type package's schema:
 * a 400 saying what is wrong otherwise.
 */
export function parseOrRefuse<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.output<Schema> {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const message = parsed.error.issues
    .map((issue) =>
      issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
    )
    .join('; ');
  throw new HTTPException(400, { message });
}

/** The JSON body of a creation or an update, validated with the type package's input schema. */
export async function parseInput<Schema extends z.ZodType>(
  schema: Schema,
  input: ProviderInput,
): Promise<z.output<Schema>> {
  return parseOrRefuse(schema, await input.json());
}
