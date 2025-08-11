import {
  type FetchFunction,
  type InferSchema,
  isAbortError,
  safeValidateTypes,
} from '@ai-sdk/provider-utils';
import {
  asSchema,
  type DeepPartial,
  isDeepEqualData,
  parsePartialJson,
  type Schema,
} from 'ai';
import { 
  $, 
  useSignal, 
  useStore, 
  type QRL,
  type Signal
} from '@builder.io/qwik';
import * as z3 from 'zod/v3';
import * as z4 from 'zod/v4';

// use function to allow for mocking in tests:
const getOriginalFetch = () => fetch;

export type Experimental_UseObjectOptions<
  SCHEMA extends z4.core.$ZodType | z3.Schema | Schema,
  RESULT,
> = {
  /**
   * The API endpoint. It should stream JSON that matches the schema as chunked text.
   */
  api: string;

  /**
   * A Zod schema that defines the shape of the complete object.
   */
  schema: SCHEMA;

  /**
   * An unique identifier. If not provided, a random one will be
   * generated. When provided, the `useObject` hook with the same `id` will
   * have shared states across components.
   */
  id?: string;

  /**
   * An optional value for the initial object.
   */
  initialValue?: DeepPartial<RESULT>;

  /**
   * Custom fetch implementation. You can use it as a middleware to intercept requests,
   * or to provide a custom fetch implementation for e.g. testing.
   */
  fetch?: FetchFunction;

  /**
   * Callback that is called when the stream has finished.
   */
  onFinish?: (event: {
    /**
     * The generated object (typed according to the schema).
     * Can be undefined if the final object does not match the schema.
     */
    object: RESULT | undefined;

    /**
     * Optional error object. This is e.g. a TypeValidationError when the final object does not match the schema.
     */
    error: Error | undefined;
  }) => Promise<void> | void;

  /**
   * Callback function to be called when an error is encountered.
   */
  onError?: (error: Error) => void;

  /**
   * Additional HTTP headers to be included in the request.
   */
  headers?: Record<string, string> | Headers;

  /**
   * The credentials mode to be used for the fetch request.
   * Possible values are: 'omit', 'same-origin', 'include'.
   * Defaults to 'same-origin'.
   */
  credentials?: RequestCredentials;
};

export type Experimental_UseObjectHelpers<RESULT, INPUT> = {
  /**
   * Calls the API with the provided input as JSON body.
   */
  submit: QRL<(input: INPUT) => void>;

  /**
   * The current value for the generated object. Updated as the API streams JSON chunks.
   */
  readonly object: Signal<DeepPartial<RESULT> | undefined>;

  /**
   * The error object of the API request if any.
   */
  readonly error: Signal<Error | undefined>;

  /**
   * Flag that indicates whether an API request is in progress.
   */
  readonly isLoading: Signal<boolean>;

  /**
   * Abort the current request immediately, keep the current partial object if any.
   */
  stop: QRL<() => void>;

  /**
   * Clear the object state.
   */
  clear: QRL<() => void>;
};

function useObject$<
  SCHEMA extends z4.core.$ZodType | z3.Schema | Schema,
  RESULT = InferSchema<SCHEMA>,
  INPUT = any,
>({
  api,
  id,
  schema, // required, in the future we will use it for validation
  initialValue,
  fetch,
  onError,
  onFinish,
  headers,
  credentials,
}: Experimental_UseObjectOptions<
  SCHEMA,
  RESULT
>): Experimental_UseObjectHelpers<RESULT, INPUT> {
  // Generate a unique ID if not provided
  const completionId = id ?? Math.random().toString(36).substring(7);

  // State signals
  const object = useSignal<DeepPartial<RESULT> | undefined>(initialValue);
  const error = useSignal<Error | undefined>(undefined);
  const isLoading = useSignal<boolean>(false);

  // Store for abort controller
  const state = useStore<{
    abortController: AbortController | null;
  }>({
    abortController: null,
  });

  const stop = $(() => {
    try {
      state.abortController?.abort();
    } catch (ignored) {
    } finally {
      isLoading.value = false;
      state.abortController = null;
    }
  });

  const clearObject = $(() => {
    error.value = undefined;
    isLoading.value = false;
    object.value = undefined;
  });

  const clear = $(async () => {
    await stop();
    await clearObject();
  });

  const submit = $(async (input: INPUT) => {
    try {
      await clearObject();
      isLoading.value = true;

      const abortController = new AbortController();
      state.abortController = abortController;

      const actualFetch = fetch ?? getOriginalFetch();
      const response = await actualFetch(api, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        credentials,
        signal: abortController.signal,
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        throw new Error(
          (await response.text()) ?? 'Failed to fetch the response.',
        );
      }

      if (response.body == null) {
        throw new Error('The response body is empty.');
      }

      let accumulatedText = '';
      let latestObject: DeepPartial<RESULT> | undefined = undefined;

      await response.body.pipeThrough(new TextDecoderStream()).pipeTo(
        new WritableStream<string>({
          async write(chunk) {
            accumulatedText += chunk;

            const { value } = await parsePartialJson(accumulatedText);
            const currentObject = value as DeepPartial<RESULT>;

            if (!isDeepEqualData(latestObject, currentObject)) {
              latestObject = currentObject;
              object.value = currentObject;
            }
          },

          async close() {
            isLoading.value = false;
            state.abortController = null;

            if (onFinish != null) {
              const validationResult = await safeValidateTypes({
                value: latestObject,
                schema: asSchema(schema),
              });

              onFinish(
                validationResult.success
                  ? { object: validationResult.value, error: undefined }
                  : { object: undefined, error: validationResult.error },
              );
            }
          },
        }),
      );
    } catch (err) {
      if (isAbortError(err)) {
        return;
      }

      if (onError && err instanceof Error) {
        onError(err);
      }

      isLoading.value = false;
      error.value = err instanceof Error ? err : new Error(String(err));
    }
  });

  return {
    submit,
    object,
    error,
    isLoading,
    stop,
    clear,
  };
}

export const experimental_useObject$ = useObject$;