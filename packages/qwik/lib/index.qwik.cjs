"use strict";
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var _messages, _status, _error, _messagesCallbacks, _statusCallbacks, _errorCallbacks, _callMessagesCallbacks, _callStatusCallbacks, _callErrorCallbacks, _state;
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const qwik = require("@builder.io/qwik");
const ai = require("ai");
const providerUtils = require("@ai-sdk/provider-utils");
const jsxRuntime = require("@builder.io/qwik/jsx-runtime");
function throttle(func, wait) {
  if (wait === void 0) {
    return func;
  }
  let timeoutId;
  let lastExecTime = 0;
  return (...args) => {
    const currentTime = Date.now();
    if (currentTime - lastExecTime > wait) {
      lastExecTime = currentTime;
      return func(...args);
    }
    if (timeoutId !== void 0) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      lastExecTime = Date.now();
      func(...args);
    }, wait - (currentTime - lastExecTime));
  };
}
class QwikChatState {
  constructor(initialMessages = []) {
    __privateAdd(this, _messages);
    __privateAdd(this, _status);
    __privateAdd(this, _error);
    __privateAdd(this, _messagesCallbacks);
    __privateAdd(this, _statusCallbacks);
    __privateAdd(this, _errorCallbacks);
    __privateAdd(this, _callMessagesCallbacks);
    __privateAdd(this, _callStatusCallbacks);
    __privateAdd(this, _callErrorCallbacks);
    __privateSet(this, _status, "ready");
    __privateSet(this, _error, void 0);
    __privateSet(this, _messagesCallbacks, /* @__PURE__ */ new Set());
    __privateSet(this, _statusCallbacks, /* @__PURE__ */ new Set());
    __privateSet(this, _errorCallbacks, /* @__PURE__ */ new Set());
    this.pushMessage = (message) => {
      __privateSet(this, _messages, __privateGet(this, _messages).concat(message));
      __privateGet(this, _callMessagesCallbacks).call(this);
    };
    this.popMessage = () => {
      __privateSet(this, _messages, __privateGet(this, _messages).slice(0, -1));
      __privateGet(this, _callMessagesCallbacks).call(this);
    };
    this.replaceMessage = (index, message) => {
      __privateSet(this, _messages, [
        ...__privateGet(this, _messages).slice(0, index),
        // We deep clone the message here to ensure proper reactivity
        this.snapshot(message),
        ...__privateGet(this, _messages).slice(index + 1)
      ]);
      __privateGet(this, _callMessagesCallbacks).call(this);
    };
    this.snapshot = (value) => structuredClone(value);
    this["~registerMessagesCallback"] = (onChange, throttleWaitMs) => {
      const callback = throttleWaitMs ? throttle(onChange, throttleWaitMs) : onChange;
      __privateGet(this, _messagesCallbacks).add(callback);
      return () => {
        __privateGet(this, _messagesCallbacks).delete(callback);
      };
    };
    this["~registerStatusCallback"] = (onChange) => {
      __privateGet(this, _statusCallbacks).add(onChange);
      return () => {
        __privateGet(this, _statusCallbacks).delete(onChange);
      };
    };
    this["~registerErrorCallback"] = (onChange) => {
      __privateGet(this, _errorCallbacks).add(onChange);
      return () => {
        __privateGet(this, _errorCallbacks).delete(onChange);
      };
    };
    __privateSet(this, _callMessagesCallbacks, () => {
      __privateGet(this, _messagesCallbacks).forEach((callback) => callback());
    });
    __privateSet(this, _callStatusCallbacks, () => {
      __privateGet(this, _statusCallbacks).forEach((callback) => callback());
    });
    __privateSet(this, _callErrorCallbacks, () => {
      __privateGet(this, _errorCallbacks).forEach((callback) => callback());
    });
    __privateSet(this, _messages, initialMessages);
  }
  get status() {
    return __privateGet(this, _status);
  }
  set status(newStatus) {
    __privateSet(this, _status, newStatus);
    __privateGet(this, _callStatusCallbacks).call(this);
  }
  get error() {
    return __privateGet(this, _error);
  }
  set error(newError) {
    __privateSet(this, _error, newError);
    __privateGet(this, _callErrorCallbacks).call(this);
  }
  get messages() {
    return __privateGet(this, _messages);
  }
  set messages(newMessages) {
    __privateSet(this, _messages, [
      ...newMessages
    ]);
    __privateGet(this, _callMessagesCallbacks).call(this);
  }
}
_messages = new WeakMap();
_status = new WeakMap();
_error = new WeakMap();
_messagesCallbacks = new WeakMap();
_statusCallbacks = new WeakMap();
_errorCallbacks = new WeakMap();
_callMessagesCallbacks = new WeakMap();
_callStatusCallbacks = new WeakMap();
_callErrorCallbacks = new WeakMap();
class Chat extends ai.AbstractChat {
  constructor({ messages, ...init }) {
    const state = new QwikChatState(messages);
    super({
      ...init,
      state
    });
    __privateAdd(this, _state);
    this["~registerMessagesCallback"] = (onChange, throttleWaitMs) => __privateGet(this, _state)["~registerMessagesCallback"](onChange, throttleWaitMs);
    this["~registerStatusCallback"] = (onChange) => __privateGet(this, _state)["~registerStatusCallback"](onChange);
    this["~registerErrorCallback"] = (onChange) => __privateGet(this, _state)["~registerErrorCallback"](onChange);
    __privateSet(this, _state, state);
  }
}
_state = new WeakMap();
function useChat$(options = {}) {
  const { experimental_throttle: throttleWaitMs, resume = false, ...rest } = options;
  const chatStore = qwik.useStore(() => ({
    instance: "chat" in rest ? rest.chat : new Chat(rest)
  }));
  const messages = qwik.useSignal([]);
  const input = qwik.useSignal("");
  const error = qwik.useSignal(void 0);
  const status = qwik.useSignal("ready");
  const shouldRecreateChat = "chat" in rest && rest.chat !== chatStore.instance || "id" in rest && chatStore.instance.id !== rest.id;
  if (shouldRecreateChat) {
    chatStore.instance = "chat" in rest ? rest.chat : new Chat(rest);
  }
  qwik.useVisibleTask$(({ track, cleanup }) => {
    track(() => chatStore.instance);
    const chat = chatStore.instance;
    const unsubscribeMessages = chat["~registerMessagesCallback"](() => {
      messages.value = [
        ...chat.messages
      ];
    }, throttleWaitMs);
    const unsubscribeStatus = chat["~registerStatusCallback"](() => {
      status.value = chat.status;
    });
    const unsubscribeError = chat["~registerErrorCallback"](() => {
      error.value = chat.error;
    });
    messages.value = [
      ...chat.messages
    ];
    status.value = chat.status;
    error.value = chat.error;
    cleanup(() => {
      unsubscribeMessages();
      unsubscribeStatus();
      unsubscribeError();
    });
  });
  qwik.useTask$(({ track }) => {
    track(() => resume);
    if (resume) {
      chatStore.instance.resumeStream();
    }
  });
  const setMessages = qwik.$((messagesParam) => {
    if (typeof messagesParam === "function") {
      messagesParam = messagesParam(chatStore.instance.messages);
    }
    chatStore.instance.messages = messagesParam;
  });
  const sendMessage = qwik.$(async (message) => {
    if (message) {
      await chatStore.instance.sendMessage(message);
    } else if (input.value.trim()) {
      await chatStore.instance.sendMessage({
        content: input.value
      });
      input.value = "";
    }
  });
  const handleInputChange = qwik.$((value) => {
    input.value = value;
  });
  const handleSubmit = qwik.$(async (event) => {
    event?.preventDefault();
    await sendMessage();
  });
  const regenerate = qwik.$(async () => {
    await chatStore.instance.regenerate();
  });
  const stop = qwik.$(() => {
    chatStore.instance.stop();
  });
  const resumeStream = qwik.$(async () => {
    await chatStore.instance.resumeStream();
  });
  const addToolResult = qwik.$(async (toolResult) => {
    await chatStore.instance.addToolResult(toolResult);
  });
  const clearError = qwik.$(() => {
    chatStore.instance.clearError();
  });
  return {
    id: chatStore.instance.id,
    messages,
    input,
    setMessages,
    error,
    status,
    sendMessage,
    regenerate,
    stop,
    resumeStream,
    addToolResult,
    clearError,
    handleInputChange,
    handleSubmit
  };
}
function useCompletion$({ api = "/api/completion", id, initialCompletion = "", initialInput = "", credentials, headers, body, streamProtocol = "data", fetch: fetch2, onFinish, onError, experimental_throttle: throttleWaitMs } = {}) {
  id || Math.random().toString(36).substring(7);
  const completion = qwik.useSignal(initialCompletion);
  const isLoading = qwik.useSignal(false);
  const error = qwik.useSignal(void 0);
  const input = qwik.useSignal(initialInput);
  const state = qwik.useStore({
    abortController: null,
    extraMetadata: {
      credentials,
      headers,
      body
    }
  });
  qwik.useTask$(({ track }) => {
    track(() => credentials);
    track(() => headers);
    track(() => body);
    state.extraMetadata = {
      credentials,
      headers,
      body
    };
  });
  const triggerRequest = qwik.$(async (prompt, options) => {
    return ai.callCompletionApi({
      api,
      prompt,
      credentials: state.extraMetadata.credentials,
      headers: {
        ...state.extraMetadata.headers,
        ...options?.headers
      },
      body: {
        ...state.extraMetadata.body,
        ...options?.body
      },
      streamProtocol,
      fetch: fetch2,
      // throttle streamed ui updates:
      setCompletion: throttle((newCompletion) => {
        completion.value = newCompletion;
      }, throttleWaitMs),
      setLoading: (loading) => {
        isLoading.value = loading;
      },
      setError: (err) => {
        error.value = err;
      },
      setAbortController: (controller) => {
        state.abortController = controller;
      },
      onFinish,
      onError
    });
  });
  const stop = qwik.$(() => {
    if (state.abortController) {
      state.abortController.abort();
      state.abortController = null;
    }
  });
  const setCompletion = qwik.$((newCompletion) => {
    completion.value = newCompletion;
  });
  const complete = qwik.$(async (prompt, options) => {
    return triggerRequest(prompt, options);
  });
  const setInput = qwik.$((newInput) => {
    input.value = newInput;
  });
  const handleSubmit = qwik.$(async (event) => {
    event?.preventDefault();
    if (input.value) {
      await complete(input.value);
    }
  });
  const handleInputChange = qwik.$((value) => {
    input.value = value;
  });
  return {
    completion,
    complete,
    error,
    setCompletion,
    stop,
    input,
    setInput,
    handleInputChange,
    handleSubmit,
    isLoading
  };
}
const getOriginalFetch = () => fetch;
function useObject$({ api, id, schema, initialValue, fetch: fetch1, onError, onFinish, headers, credentials }) {
  id ?? Math.random().toString(36).substring(7);
  const object = qwik.useSignal(initialValue);
  const error = qwik.useSignal(void 0);
  const isLoading = qwik.useSignal(false);
  const state = qwik.useStore({
    abortController: null
  });
  const stop = qwik.$(() => {
    try {
      state.abortController?.abort();
    } catch (ignored) {
    } finally {
      isLoading.value = false;
      state.abortController = null;
    }
  });
  const clearObject = qwik.$(() => {
    error.value = void 0;
    isLoading.value = false;
    object.value = void 0;
  });
  const clear = qwik.$(async () => {
    await stop();
    await clearObject();
  });
  const submit = qwik.$(async (input) => {
    try {
      await clearObject();
      isLoading.value = true;
      const abortController = new AbortController();
      state.abortController = abortController;
      const actualFetch = fetch1 ?? getOriginalFetch();
      const response = await actualFetch(api, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers
        },
        credentials,
        signal: abortController.signal,
        body: JSON.stringify(input)
      });
      if (!response.ok) {
        throw new Error(await response.text() ?? "Failed to fetch the response.");
      }
      if (response.body == null) {
        throw new Error("The response body is empty.");
      }
      let accumulatedText = "";
      let latestObject = void 0;
      await response.body.pipeThrough(new TextDecoderStream()).pipeTo(new WritableStream({
        async write(chunk) {
          accumulatedText += chunk;
          const { value } = await ai.parsePartialJson(accumulatedText);
          const currentObject = value;
          if (!ai.isDeepEqualData(latestObject, currentObject)) {
            latestObject = currentObject;
            object.value = currentObject;
          }
        },
        async close() {
          isLoading.value = false;
          state.abortController = null;
          if (onFinish != null) {
            const validationResult = await providerUtils.safeValidateTypes({
              value: latestObject,
              schema: ai.asSchema(schema)
            });
            onFinish(validationResult.success ? {
              object: validationResult.value,
              error: void 0
            } : {
              object: void 0,
              error: validationResult.error
            });
          }
        }
      }));
    } catch (err) {
      if (providerUtils.isAbortError(err)) {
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
    clear
  };
}
const experimental_useObject$ = useObject$;
const Chat$ = qwik.component$(({ chat, class: className = "", placeholder = "Type your message...", disabled = false }) => {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", {
    class: `ai-chat ${className}`,
    children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", {
        class: "ai-chat-messages",
        children: [
          chat.messages.value.map((message, index) => /* @__PURE__ */ jsxRuntime.jsxs("div", {
            class: `ai-message ai-message-${message.role}`,
            children: [
              /* @__PURE__ */ jsxRuntime.jsx("div", {
                class: "ai-message-content",
                children: typeof message.content === "string" ? message.content : message.content?.map((part, partIndex) => /* @__PURE__ */ jsxRuntime.jsx("div", {
                  class: "ai-message-part",
                  children: part.type === "text" ? part.text : `[${part.type}]`
                }, partIndex))
              }),
              message.toolInvocations && message.toolInvocations.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", {
                class: "ai-tool-invocations",
                children: message.toolInvocations.map((tool, toolIndex) => /* @__PURE__ */ jsxRuntime.jsxs("div", {
                  class: "ai-tool-invocation",
                  children: [
                    /* @__PURE__ */ jsxRuntime.jsx("strong", {
                      children: tool.toolName
                    }),
                    tool.state === "result" && /* @__PURE__ */ jsxRuntime.jsx("pre", {
                      class: "ai-tool-result",
                      children: JSON.stringify(tool.result, null, 2)
                    })
                  ]
                }, toolIndex))
              })
            ]
          }, `${message.id}-${index}`)),
          chat.status.value === "streaming" && /* @__PURE__ */ jsxRuntime.jsx("div", {
            class: "ai-message ai-message-assistant ai-loading",
            children: /* @__PURE__ */ jsxRuntime.jsx("div", {
              class: "ai-message-content",
              children: "Thinking..."
            })
          })
        ]
      }),
      chat.error.value && /* @__PURE__ */ jsxRuntime.jsxs("div", {
        class: "ai-error",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("strong", {
            children: "Error:"
          }),
          " ",
          chat.error.value.message,
          /* @__PURE__ */ jsxRuntime.jsx("button", {
            type: "button",
            onClick$: chat.clearError,
            class: "ai-error-dismiss",
            children: "✕"
          })
        ]
      }),
      /* @__PURE__ */ jsxRuntime.jsxs("form", {
        onSubmit$: chat.handleSubmit,
        class: "ai-chat-form",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("input", {
            type: "text",
            value: chat.input.value,
            onInput$: (e) => chat.handleInputChange(e.target.value),
            placeholder,
            disabled: disabled || chat.status.value === "streaming",
            class: "ai-chat-input"
          }),
          /* @__PURE__ */ jsxRuntime.jsx("button", {
            type: "submit",
            disabled: disabled || chat.status.value === "streaming" || !chat.input.value.trim(),
            class: "ai-chat-submit",
            children: chat.status.value === "streaming" ? "Sending..." : "Send"
          })
        ]
      }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", {
        class: "ai-chat-controls",
        children: [
          chat.status.value === "streaming" && /* @__PURE__ */ jsxRuntime.jsx("button", {
            type: "button",
            onClick$: chat.stop,
            class: "ai-control-button",
            children: "Stop"
          }),
          chat.messages.value.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("button", {
            type: "button",
            onClick$: chat.regenerate,
            class: "ai-control-button",
            children: "Regenerate"
          })
        ]
      })
    ]
  });
});
exports.Chat = Chat;
exports.Chat$ = Chat$;
exports.experimental_useObject$ = experimental_useObject$;
exports.useChat$ = useChat$;
exports.useCompletion$ = useCompletion$;
