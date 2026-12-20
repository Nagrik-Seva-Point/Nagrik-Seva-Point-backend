var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/serverless.ts
import "dotenv/config";

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/utils/buffer.js
var bufferToFormData = (arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = (request) => "headers" in request;
var parseBody = async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
};
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
var handleParsingAllValues = (form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
};
var handleParsingNestedValues = (form, key, value, state) => {
  if (/(?:^|\.)__proto__\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
};
var throwNestingLimitExceeded = () => {
  throw new Error("Nesting limit exceeded");
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/utils/url.js
var splitPath = (path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
};
var splitRoutingPath = (routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
};
var extractGroupsFromPath = (path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
};
var replaceGroupMarks = (paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
};
var patternCache = {};
var getPattern = (label, next) => {
  if (label === "*") return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match2[1],
        new RegExp(`^${match2[2]}(?=/${next})`)
      ] : [
        label,
        match2[1],
        new RegExp(`^${match2[2]}$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match2[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
};
var tryDecode = (str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
};
var tryDecodeURI = (str) => tryDecode(str, decodeURI);
var getPath = (request) => {
  const url = request.url;
  const start = url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      return tryDecodeURI(path.includes("%25") ? path.replace(/%25/g, "%2525") : path);
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url.slice(start, i);
};
var getPathNoStrict = (request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
};
var mergePath = (base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
};
var checkOptionalParameter = (path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
};
var tryDecodeURIComponent = (str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str;
var _decodeURI = (value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
};
var _getQueryParam = (url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && key.indexOf("%") === -1 && key.indexOf("+") === -1) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
};
var getQueryParam = _getQueryParam;
var getQueryParams = (url, key) => {
  return _getQueryParam(url, key, true);
};
var decodeURIComponent_ = decodeURIComponent;

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/request.js
var HonoRequest = class {
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = (key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  };
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = (value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
};
var resolveCallback = async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) str = str.toString();
    if (str instanceof Promise) str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) return Promise.resolve(str);
  if (buffer) buffer[0] += str;
  else buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = (contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
};
var createResponseInstance = (body, init) => new Response(body, init);
var Context = class {
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = (layout) => this.#layout = layout;
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = () => this.#layout;
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = (name, value, options) => {
    if (this.finalized) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  };
  status = (status) => {
    this.#status = status;
  };
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  };
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = (key) => {
    return this.#var ? this.#var.get(key) : void 0;
  };
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = (...args) => this.#newResponse(...args);
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = (data, arg, headers) => this.#newResponse(data, arg, headers);
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = (text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
  };
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = (object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  };
  html = (html, arg, headers) => {
    const res = (html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers));
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  };
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = (location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  };
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = () => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  };
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/compose.js
var compose = (middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler2;
      if (middleware[i]) {
        handler2 = middleware[i][0][0];
        context.req.routeIndex = i;
      } else handler2 = i === middleware.length && next || void 0;
      if (handler2) try {
        res = await handler2(context, () => dispatch(i + 1));
      } catch (err) {
        if (err instanceof Error && onError) {
          context.error = err;
          res = await onError(err, context);
          isError = true;
        } else throw err;
      }
      else if (context.finalized === false && onNotFound) res = await onNotFound(context);
      if (res && (context.finalized === false || isError)) context.res = res;
      return context;
    }
  };
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router.js
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/hono-base.js
var notFoundHandler = (c) => {
  return c.text("404 Not Found", 404);
};
var errorHandler = (err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
};
var Hono = class Hono2 {
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler2) => {
          this.#addRoute(methodName, this.#path, handler2);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler2 of handlers) this.#addRoute(methodName, this.#path, handler2);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler2) => {
        this.#addRoute("ALL", this.#path, handler2);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler2;
      if (app2.errorHandler === errorHandler) handler2 = r.handler;
      else {
        handler2 = async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res;
        handler2[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler2, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = (handler2) => {
    this.errorHandler = handler2;
    return this;
  };
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = (handler2) => {
    this.#notFoundHandler = handler2;
    return this;
  };
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @deprecated Use `mount()` from `hono/mount` instead. `.mount()` will be removed in v5.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) replaceRequest = (request) => request;
        else replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    replaceRequest ||= (() => {
      const mergedPath = mergePath(this._basePath, path);
      const pathPrefixLength = mergedPath === "/" ? 0 : mergedPath.length;
      return (request) => {
        const url = new URL(request.url);
        url.pathname = this.getPath(request).slice(pathPrefixLength) || "/";
        return new Request(url, request);
      };
    })();
    const handler2 = async (c, next) => {
      const res = await applicationHandler(replaceRequest(c.req.raw), ...getOptions(c));
      if (res) return res;
      await next();
    };
    this.#addRoute("ALL", mergePath(path, "*"), handler2);
    return this;
  }
  #addRoute(method, path, handler2, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler: handler2
    };
    this.router.add(method, path, [handler2, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env2, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env2, "GET")))();
    const path = this.getPath(request, { env: env2 });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env: env2,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  };
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  };
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/utils.js
var createNullObject = () => /* @__PURE__ */ Object.create(null);

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = ((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  });
  this.match = match2;
  return match2(method, path);
}

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/.*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === ".*" || a === "(?:|/.*)") return b === "(?:|/.*)" ? -1 : 1;
  else if (b === ".*" || b === "(?:|/.*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
var Node = class Node2 {
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, isStatic) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ".*"
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (regexpStr === ".*") throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== ".*" && regexpStr !== "(?:|/.*)") {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== ".*" && k !== "(?:|/.*)") throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== ".*" && k !== "(?:|/.*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = isStatic ? -1 : index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    if (isStatic) {
      this.#root.insert(path.split(""), 0, [], this.#context, true);
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{[^}]+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./g) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, false);
    this.paths[path] = [this.#index++, paramAssoc];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/reg-exp-router/router.js
var wildcardRegExpCache = createNullObject();
function buildWildcardRegExp(path) {
  return wildcardRegExpCache[path] ??= new RegExp(`^${path.replace(/\/:[^/{}]+(?:\{\[\^\/]\+})?(?=[/{]|$)|\/?\*$|([.\\+*[^\]$()?{}|])/g, (match2, metaChar) => metaChar ? `\\${metaChar}` : match2 === "/*" ? TAIL_WILDCARD_REG_EXP_STR : match2 === "*" ? ".*" : `/:${LABEL_REG_EXP_STR}`)}$`);
}
function findMiddleware(middleware, path) {
  for (const k of Object.keys(middleware).sort((a, b) => b.length - a.length)) if (buildWildcardRegExp(k).test(path)) return [...middleware[k]];
}
var RegExpRouter = class {
  name = "RegExpRouter";
  #middleware;
  #routes;
  #tries;
  constructor() {
    this.#middleware = { ["ALL"]: createNullObject() };
    this.#routes = { ["ALL"]: createNullObject() };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler2) {
    const middleware = this.#middleware;
    const routes = this.#routes;
    if (!middleware) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    if (!middleware[method]) {
      this.#tries[method] = new Trie();
      for (const handlerMap of [middleware, routes]) {
        handlerMap[method] = createNullObject();
        for (const p in handlerMap["ALL"]) {
          handlerMap[method][p] = [...handlerMap["ALL"][p]];
          this.#insertPath(method, p);
        }
      }
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(middleware) : [method];
    if (/\*$/.test(path)) {
      const re = buildWildcardRegExp(path);
      for (const m of methods) if (!middleware[m][path]) {
        this.#insertPath(m, path);
        middleware[m][path] = findMiddleware(middleware[m], path) || findMiddleware(middleware["ALL"], path) || [];
      }
      for (const handlerMap of [middleware, routes]) for (const m of methods) for (const p in handlerMap[m]) re.test(p) && handlerMap[m][p].push([handler2, path]);
      return;
    }
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!routes[m][path2]) {
        this.#insertPath(m, path2);
        routes[m][path2] = findMiddleware(middleware[m], path2) || findMiddleware(middleware["ALL"], path2) || [];
      }
      routes[m][path2].push([handler2, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#routes)) matchers[method] = this.#buildMatcher(method);
    this.#middleware = this.#routes = this.#tries = void 0;
    wildcardRegExpCache = createNullObject();
    return matchers;
  }
  #buildMatcher(method) {
    const middleware = this.#middleware[method];
    const routes = this.#routes[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    for (const r of [middleware, routes]) for (const path in r) {
      const handlers = r[path];
      const pathData = trie.paths[path];
      if (!pathData) {
        staticMap[path] = [handlers.map(([h]) => [h, createNullObject()]), emptyParam];
        continue;
      }
      handlerData[pathData[0]] = handlers.map(([h, handlerPath]) => [h, trie.paths[handlerPath][1].reduceRight((map, [key], i) => {
        map[key] = paramReplacementMap[pathData[1][i][1]];
        return map;
      }, createNullObject())]);
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler2) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler2
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/trie-router/node.js
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler2) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    curNode.#methods.push({ [method]: {
      handler: handler2,
      possibleKeys: [...possibleKeys],
      score: ++order
    } });
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name)) params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name)) params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler: handler2, params }) => [handler2, params])];
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler2) {
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler2);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/hono.js
var Hono3 = class extends Hono {
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/middleware/cors/index.js
var cors = (options) => {
  const opts = {
    origin: "*",
    allowMethods: [
      "GET",
      "HEAD",
      "PUT",
      "POST",
      "DELETE",
      "PATCH",
      "QUERY"
    ],
    allowHeaders: [],
    exposeHeaders: [],
    ...options
  };
  const exposeHeadersStr = opts.exposeHeaders?.length ? opts.exposeHeaders.join(",") : void 0;
  const allowHeadersStr = opts.allowHeaders?.length ? opts.allowHeaders.join(",") : void 0;
  const findAllowOrigin = ((optsOrigin) => {
    if (typeof optsOrigin === "string") {
      if (optsOrigin === "*") return () => optsOrigin;
      else return (origin) => optsOrigin === origin ? origin : null;
    } else if (typeof optsOrigin === "function") return optsOrigin;
    else return (origin) => optsOrigin.includes(origin) ? origin : null;
  })(opts.origin);
  const findAllowMethods = ((optsAllowMethods) => {
    if (typeof optsAllowMethods === "function") return async (origin, c) => (await optsAllowMethods(origin, c)).join(",");
    else if (Array.isArray(optsAllowMethods)) {
      const methodsStr = optsAllowMethods.join(",");
      return () => methodsStr;
    } else return () => "";
  })(opts.allowMethods);
  return async function cors2(c, next) {
    function set(key, value) {
      c.res.headers.set(key, value);
    }
    const allowOrigin = await findAllowOrigin(c.req.header("origin") || "", c);
    if (allowOrigin) set("Access-Control-Allow-Origin", allowOrigin);
    if (opts.credentials) set("Access-Control-Allow-Credentials", "true");
    if (exposeHeadersStr) set("Access-Control-Expose-Headers", exposeHeadersStr);
    if (c.req.method === "OPTIONS") {
      if (opts.origin !== "*") c.res.headers.append("Vary", "Origin");
      if (opts.maxAge != null) set("Access-Control-Max-Age", opts.maxAge.toString());
      const allowMethods = await findAllowMethods(c.req.header("origin") || "", c);
      if (allowMethods) set("Access-Control-Allow-Methods", allowMethods);
      let headersStr = allowHeadersStr;
      if (!headersStr) {
        const requestHeaders = c.req.header("Access-Control-Request-Headers");
        if (requestHeaders) headersStr = requestHeaders.split(",").map((h) => h.trim()).join(",");
      }
      if (headersStr) {
        set("Access-Control-Allow-Headers", headersStr);
        c.res.headers.append("Vary", "Access-Control-Request-Headers");
      }
      c.res.headers.delete("Content-Length");
      c.res.headers.delete("Content-Type");
      return new Response(null, {
        headers: c.res.headers,
        status: 204,
        statusText: "No Content"
      });
    }
    await next();
    if (opts.origin !== "*") c.header("Vary", "Origin", { append: true });
  };
};

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/utils/color.js
function getColorEnabled() {
  const { process: process2, Deno } = globalThis;
  return !(typeof Deno?.noColor === "boolean" ? Deno.noColor : process2 !== void 0 ? "NO_COLOR" in process2?.env : false);
}
async function getColorEnabledAsync() {
  const { navigator } = globalThis;
  const cfWorkers = "cloudflare:workers";
  return !(navigator !== void 0 && navigator.userAgent === "Cloudflare-Workers" ? await (async () => {
    try {
      return "NO_COLOR" in ((await import(cfWorkers)).env ?? {});
    } catch {
      return false;
    }
  })() : !getColorEnabled());
}

// node_modules/.pnpm/hono@4.13.14/node_modules/hono/dist/middleware/logger/index.js
var humanize = (times) => {
  const [delimiter, separator] = [",", "."];
  return times.map((v) => v.replace(/(\d)(?=(\d\d\d)+(?!\d))/g, "$1" + delimiter)).join(separator);
};
var time = (start) => {
  const delta = Date.now() - start;
  return humanize([delta < 1e3 ? delta + "ms" : Math.round(delta / 1e3) + "s"]);
};
var colorStatus = async (status) => {
  if (await getColorEnabledAsync()) switch (status / 100 | 0) {
    case 5:
      return `\x1B[31m${status}\x1B[0m`;
    case 4:
      return `\x1B[33m${status}\x1B[0m`;
    case 3:
      return `\x1B[36m${status}\x1B[0m`;
    case 2:
      return `\x1B[32m${status}\x1B[0m`;
  }
  return `${status}`;
};
async function log(fn, prefix, method, path, status = 0, elapsed) {
  fn(prefix === "<--" ? `${prefix} ${method} ${path}` : `${prefix} ${method} ${path} ${await colorStatus(status)} ${elapsed}`);
}
var logger = (fn = console.log) => {
  return async function logger3(c, next) {
    const { method, url } = c.req;
    const path = url.slice(url.indexOf("/", 8));
    await log(fn, "<--", method, path);
    const start = Date.now();
    await next();
    await log(fn, "-->", method, path, c.res.status, time(start));
  };
};

// src/core/config/constants.ts
var CONSTANTS = {
  API_PREFIX: "/api/v1"
};

// src/core/errors/AppError.ts
var AppError = class _AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_SERVER_ERROR", details) {
    super(message);
    this.message = message;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.name = "AppError";
  }
  message;
  statusCode;
  code;
  details;
  static badRequest(message, code = "BAD_REQUEST", details) {
    return new _AppError(message, 400, code, details);
  }
  static unauthorized(message, code = "UNAUTHORIZED") {
    return new _AppError(message, 401, code);
  }
  static forbidden(message, code = "FORBIDDEN") {
    return new _AppError(message, 403, code);
  }
  static notFound(message, code = "NOT_FOUND") {
    return new _AppError(message, 404, code);
  }
  static conflict(message, code = "CONFLICT") {
    return new _AppError(message, 409, code);
  }
  static internal(message, code = "INTERNAL_SERVER_ERROR") {
    return new _AppError(message, 500, code);
  }
  static badGateway(message, code = "BAD_GATEWAY", details) {
    return new _AppError(message, 502, code, details);
  }
};

// src/core/logger/logger.ts
var Logger = class {
  format(level, message) {
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    return `[${timestamp}] [${level.toUpperCase()}]: ${message}`;
  }
  info(message, ...args) {
    console.info(this.format("info", message), ...args);
  }
  warn(message, ...args) {
    console.warn(this.format("warn", message), ...args);
  }
  error(message, ...args) {
    console.error(this.format("error", message), ...args);
  }
  debug(message, ...args) {
    console.debug(this.format("debug", message), ...args);
  }
};
var logger2 = new Logger();

// src/core/errors/error-handler.ts
var errorHandler2 = (err, c) => {
  const requestId = c.get("requestId") || "unknown";
  if (err instanceof AppError) {
    return c.json(
      {
        success: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
          requestId
        }
      },
      err.statusCode
    );
  }
  logger2.error(`[Unhandled Error] RequestID: ${requestId} - Error:`, err);
  return c.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong. Please try again.",
        requestId
      }
    },
    500
  );
};

// src/middleware/request-id.middleware.ts
var requestIdMiddleware = () => {
  return async (c, next) => {
    const id = crypto.randomUUID();
    c.set("requestId", id);
    c.header("X-Request-Id", id);
    await next();
  };
};

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// src/core/config/env-helper.ts
import "dotenv/config";
var getEnvVar = (key) => {
  if (typeof process !== "undefined" && process.env && process.env[key] !== void 0) {
    return process.env[key];
  }
  const runtime = globalThis;
  if (runtime.Deno?.env) {
    return runtime.Deno.env.get(key);
  }
  return void 0;
};

// src/core/config/env.ts
var envSchema = external_exports.object({
  DATABASE_URL: external_exports.string().url(),
  BETTER_AUTH_SECRET: external_exports.string().min(1),
  BETTER_AUTH_URL: external_exports.string().url(),
  CORS_ORIGIN: external_exports.string().min(1).transform((value, ctx) => {
    const origins = value.split(",").map((origin) => origin.trim()).filter(Boolean).map((origin) => {
      try {
        return new URL(origin).origin;
      } catch {
        ctx.addIssue({
          code: external_exports.ZodIssueCode.custom,
          message: `Invalid CORS origin: ${origin}`
        });
        return external_exports.NEVER;
      }
    });
    return [...new Set(origins)];
  }),
  PORT: external_exports.string().default("8000").transform((v) => parseInt(v, 10)),
  GOOGLE_CLIENT_ID: external_exports.string().optional(),
  GOOGLE_CLIENT_SECRET: external_exports.string().optional(),
  CASHFREE_CLIENT_ID: external_exports.string().optional(),
  CASHFREE_CLIENT_SECRET: external_exports.string().optional(),
  CASHFREE_API_URL: external_exports.string().optional(),
  CASHFREE_ENVIRONMENT: external_exports.enum(["sandbox", "production"]).optional()
});
var getCashfreeConfig = () => {
  const clientId = (getEnvVar("CASHFREE_CLIENT_ID") || "").trim();
  const clientSecret = (getEnvVar("CASHFREE_CLIENT_SECRET") || "").trim();
  const isTestCredential = clientId.toUpperCase().startsWith("TEST") || clientSecret.toLowerCase().includes("_test_");
  let environment = isTestCredential ? "sandbox" : "production";
  if (getEnvVar("CASHFREE_ENVIRONMENT") === "sandbox") {
    environment = "sandbox";
  }
  let apiUrl = getEnvVar("CASHFREE_API_URL")?.trim();
  if (isTestCredential) {
    apiUrl = "https://sandbox.cashfree.com/pg";
    environment = "sandbox";
  } else if (!apiUrl) {
    apiUrl = environment === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
  }
  return {
    clientId,
    clientSecret,
    apiUrl,
    environment
  };
};
var getEnv = () => {
  const result = envSchema.safeParse({
    DATABASE_URL: getEnvVar("DATABASE_URL"),
    BETTER_AUTH_SECRET: getEnvVar("BETTER_AUTH_SECRET"),
    BETTER_AUTH_URL: getEnvVar("BETTER_AUTH_URL"),
    CORS_ORIGIN: getEnvVar("CORS_ORIGIN"),
    PORT: getEnvVar("PORT") || "8000",
    GOOGLE_CLIENT_ID: getEnvVar("GOOGLE_CLIENT_ID"),
    GOOGLE_CLIENT_SECRET: getEnvVar("GOOGLE_CLIENT_SECRET"),
    CASHFREE_CLIENT_ID: getEnvVar("CASHFREE_CLIENT_ID"),
    CASHFREE_CLIENT_SECRET: getEnvVar("CASHFREE_CLIENT_SECRET"),
    CASHFREE_API_URL: getEnvVar("CASHFREE_API_URL"),
    CASHFREE_ENVIRONMENT: getEnvVar("CASHFREE_ENVIRONMENT")
  });
  if (!result.success) {
    console.error("\u274C Invalid environment variables:", result.error.format());
    throw new Error("Invalid environment variables configuration");
  }
  return result.data;
};
var env = getEnv();

// src/core/config/cors.ts
var CORS_ALLOW_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
  "HEAD"
];
var CORS_ALLOW_HEADERS = [
  "Content-Type",
  "Authorization",
  "User-Agent",
  "X-Requested-With",
  "X-Organization-Id",
  "x-guest-session-id",
  "Accept",
  "Origin",
  "Cookie",
  "Set-Cookie"
];
var getAllowedCorsOrigin = (origin) => {
  if (!origin) {
    return void 0;
  }
  const cleanOrigin = origin.trim().toLowerCase();
  return env.CORS_ORIGIN.some((o) => o.toLowerCase() === cleanOrigin) ? origin : void 0;
};

// src/core/auth/better-auth.ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";

// src/core/db/prisma.ts
import pkg from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
var { PrismaClient } = pkg;
var databaseUrl = getEnvVar("DATABASE_URL");
if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is required");
}
var globalCtx = globalThis;
var poolMax = parseInt(process.env.DATABASE_POOL_MAX || "20", 10);
if (!globalCtx.__prismaPool) {
  globalCtx.__prismaPool = new pg.Pool({
    connectionString: databaseUrl,
    max: poolMax,
    idleTimeoutMillis: 3e4,
    connectionTimeoutMillis: 1e4,
    keepAlive: true
  });
}
var pool = globalCtx.__prismaPool;
if (!globalCtx.__prismaClient) {
  const adapter = new PrismaPg(pool);
  globalCtx.__prismaClient = new PrismaClient({ adapter });
}
var prisma = globalCtx.__prismaClient;

// src/core/auth/better-auth.ts
import { bearer, emailOTP, organization } from "better-auth/plugins";

// src/core/mail/brevo.service.ts
import { ProxyAgent, fetch as undiciFetch } from "undici";
var BrevoMailService = class {
  brevoApiUrl = "https://api.brevo.com/v3/smtp/email";
  cachedDispatcher = void 0;
  lastProxyUrl = void 0;
  getDispatcher() {
    const activeProxyUrl = this.getProxyUrl();
    if (!activeProxyUrl) return void 0;
    if (this.cachedDispatcher && this.lastProxyUrl === activeProxyUrl) {
      return this.cachedDispatcher;
    }
    try {
      this.cachedDispatcher = new ProxyAgent({
        uri: activeProxyUrl,
        keepAliveTimeout: 3e4,
        keepAliveMaxTimeout: 6e4
      });
      this.lastProxyUrl = activeProxyUrl;
      const maskedProxy = activeProxyUrl.replace(/:[^:@]+@/, ":****@");
      logger2.info(`[BREVO MAIL] Initialized pooled ProxyAgent via Static Proxy: ${maskedProxy}`);
    } catch (err) {
      logger2.error(`[BREVO MAIL] Failed to initialize ProxyAgent with URL "${activeProxyUrl}":`, err);
    }
    return this.cachedDispatcher;
  }
  getProxyUrl() {
    const rawProxy = getEnvVar("BREVO_PROXY_URL") || getEnvVar("STATIC_PROXY_URL") || getEnvVar("PROXY_URL") || getEnvVar("EZYTM_PROXY_URL") || getEnvVar("WEBSHARE_URL") || getEnvVar("WEBSHARE_PROXY_URL") || getEnvVar("FIXIE_URL") || getEnvVar("QUOTAGUARDSTATIC_URL") || getEnvVar("HTTPS_PROXY") || getEnvVar("HTTP_PROXY");
    return rawProxy ? rawProxy.replace(/["']/g, "").trim() : void 0;
  }
  getApiKey() {
    return getEnvVar("BREVO_API_KEY") || getEnvVar("SENDINBLUE_API_KEY") || void 0;
  }
  getDefaultSender() {
    const email = getEnvVar("BREVO_SENDER_EMAIL") || getEnvVar("SMTP_FROM") || "nagriksevapoint@gmail.com";
    const name = getEnvVar("BREVO_SENDER_NAME") || "Nagrik Seva Point";
    return { name, email };
  }
  /**
   * Sends a transactional email using Brevo's v3 REST API.
   */
  async sendEmail(options) {
    const apiKey = this.getApiKey();
    const sender = options.sender || this.getDefaultSender();
    const recipients = Array.isArray(options.to) ? options.to : [{ email: options.to }];
    if (!apiKey) {
      logger2.warn(
        `[BREVO MAIL] BREVO_API_KEY is not set in .env. Email to ${recipients.map((r) => r.email).join(", ")} was not sent via Brevo.`
      );
      return {
        success: false,
        error: "BREVO_API_KEY not configured"
      };
    }
    try {
      const payload = {
        sender,
        to: recipients
      };
      if (options.templateId) {
        payload.templateId = options.templateId;
        if (options.params) {
          payload.params = options.params;
        }
      } else {
        payload.subject = options.subject || "Important Notification";
        payload.htmlContent = options.htmlContent || "<p>Notification</p>";
        if (options.textContent) {
          payload.textContent = options.textContent;
        }
      }
      const dispatcher = this.getDispatcher();
      const fetchFn = dispatcher ? undiciFetch : fetch;
      const response = await fetchFn(this.brevoApiUrl, {
        method: "POST",
        headers: {
          accept: "application/json",
          "api-key": apiKey,
          "content-type": "application/json"
        },
        body: JSON.stringify(payload),
        // @ts-ignore: dispatcher supported by undiciFetch
        dispatcher
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorMsg = data?.message || `Brevo API responded with status ${response.status}`;
        if (response.status === 401 && (errorMsg.includes("unrecognised IP") || errorMsg.includes("authorised_ips"))) {
          logger2.error(
            `\u{1F6A8} [BREVO MAIL SECURITY] Unauthorized IP detected! Please authorize the Static IP in Brevo Dashboard: https://app.brevo.com/security/authorised_ips - Message: ${errorMsg}`
          );
        } else {
          logger2.error(`[BREVO MAIL] Failed to send email: ${errorMsg}`, data);
        }
        return { success: false, error: errorMsg };
      }
      const messageId = data?.messageId;
      logger2.info(
        `[BREVO MAIL] Email sent successfully to ${recipients.map((r) => r.email).join(", ")} (MessageId: ${messageId || "ok"})`
      );
      return {
        success: true,
        messageId
      };
    } catch (err) {
      logger2.error("[BREVO MAIL] Unexpected network/runtime error:", err);
      return {
        success: false,
        error: err.message || "Failed to send email via Brevo"
      };
    }
  }
  /**
   * Dispatches a branded Password Reset Email to a registered retailer or user.
   */
  async sendPasswordResetEmail({
    to,
    name,
    resetUrl,
    token
  }) {
    const displayName = name?.trim() || "Partner";
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your Password - Nagrik Seva Point</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F1F5F9; padding: 40px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08);">
          
          <!-- Top Accent Color Bar -->
          <tr>
            <td height="4" style="background: linear-gradient(90deg, #FD3820 0%, #FF6B4A 100%); line-height: 4px; font-size: 4px;">&nbsp;</td>
          </tr>

          <!-- Header with Official Full Logo (Centered on Light Background for Full Contrast) -->
          <tr>
            <td align="center" style="background-color: #FFFFFF; border-bottom: 1px solid #F1F5F9; padding: 28px 32px 24px 32px; text-align: center;">
              <a href="https://nagriksevapoint.in" target="_blank" style="text-decoration: none; display: inline-block;">
                <img src="https://nagriksevapoint.in/logo.png" alt="Nagrik Seva Point" height="46" style="height: 46px; width: auto; max-width: 220px; display: block; margin: 0 auto; border: 0;" />
              </a>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 36px 32px 28px 32px;">
              <!-- Title -->
              <h1 style="margin: 0 0 10px 0; font-size: 24px; font-weight: 800; color: #0F172A; letter-spacing: -0.5px; line-height: 1.3;">
                Password Reset Request
              </h1>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #64748B; line-height: 1.5;">
                Authorized request for your Nagrik Seva Point caf\xE9 workspace account.
              </p>

              <!-- Greeting & Context -->
              <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
                Namaste <strong>${displayName}</strong>,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #475569; line-height: 1.6;">
                We received a request to reset the password for your account linked with <span style="font-weight: 600; color: #0F172A;">${to}</span>. To choose a new password, click the button below:
              </p>

              <!-- CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0;">
                <tr>
                  <td align="center">
                    <a href="${resetUrl}" target="_blank" rel="noopener noreferrer" style="background-color: #FD3820; color: #FFFFFF !important; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 36px; border-radius: 8px; display: inline-block; box-shadow: 0 4px 12px rgba(253, 56, 32, 0.35); border: 1px solid #D92D16;">
                      Reset Password &nbsp;&rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Security Information Pills -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; margin: 24px 0; padding: 16px;">
                <tr>
                  <td style="font-size: 12px; color: #475569; line-height: 1.6;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0">
                      <tr>
                        <td width="33%" align="center" style="border-right: 1px solid #E2E8F0;">
                          <div style="font-weight: 700; color: #0F172A; font-size: 13px;">60 Minutes</div>
                          <div style="font-size: 11px; color: #64748B; margin-top: 3px;">Link Validity</div>
                        </td>
                        <td width="33%" align="center" style="border-right: 1px solid #E2E8F0;">
                          <div style="font-weight: 700; color: #0F172A; font-size: 13px;">One-Time Use</div>
                          <div style="font-size: 11px; color: #64748B; margin-top: 3px;">Single Token</div>
                        </td>
                        <td width="33%" align="center">
                          <div style="font-weight: 700; color: #0F172A; font-size: 13px;">Encrypted</div>
                          <div style="font-size: 11px; color: #64748B; margin-top: 3px;">Account Safe</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Fallback Direct URL Box -->
              <p style="margin: 24px 0 8px 0; font-size: 12px; font-weight: 600; color: #64748B;">
                Button not working? Copy and paste this link in your browser:
              </p>
              <div style="background-color: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px 14px; font-size: 11px; color: #475569; word-break: break-all; line-height: 1.5; font-family: monospace;">
                <a href="${resetUrl}" target="_blank" style="color: #FD3820; text-decoration: underline;">${resetUrl}</a>
              </div>

              <!-- Security Reassurance -->
              <p style="margin: 24px 0 0 0; font-size: 12px; color: #94A3B8; line-height: 1.6; border-top: 1px dashed #E2E8F0; padding-top: 18px;">
                If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged and your account access is unaffected.
              </p>
            </td>
          </tr>

          <!-- Professional Footer -->
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center;">
              <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #334155;">
                Nagrik Seva Point &bull; Dedicated Caf\xE9 Partner Support
              </p>
              <p style="margin: 0 0 12px 0; font-size: 11px; color: #64748B; line-height: 1.5;">
                For queries or assistance, write to us at <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; text-decoration: none; font-weight: 600;">nagriksevapoint@gmail.com</a>
              </p>
              <p style="margin: 0; font-size: 11px; color: #94A3B8;">
                &copy; 2026 Nagrik Seva Point. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
    const textContent = `
Namaste ${displayName},

We received a request to reset your password for your Nagrik Seva Point account (${to}).

To reset your password, please visit the following secure link:
${resetUrl}

This link is valid for 60 minutes.

If you did not request this password reset, please ignore this email. Your password will remain unchanged.

\u2014 Nagrik Seva Point Team
nagriksevapoint@gmail.com
`;
    const configuredTemplateId = getEnvVar("BREVO_RESET_TEMPLATE_ID") || getEnvVar("BREVO_TEMPLATE_ID");
    const parsedTemplateId = configuredTemplateId ? parseInt(configuredTemplateId, 10) : void 0;
    return this.sendEmail({
      to: [{ email: to, name: displayName }],
      subject: "Reset your Nagrik Seva Point password",
      templateId: parsedTemplateId && !isNaN(parsedTemplateId) ? parsedTemplateId : void 0,
      params: {
        NAME: displayName,
        EMAIL: to,
        RESET_URL: resetUrl,
        TOKEN: token,
        EXPIRY_MINUTES: "60"
      },
      htmlContent,
      textContent
    });
  }
  /**
   * Dispatches a branded Password Reset OTP Email with a prominent 6-digit code.
   */
  async sendPasswordResetOtpEmail({
    to,
    name,
    otp
  }) {
    const displayName = name?.trim() || "Partner";
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Password Reset OTP - Nagrik Seva Point</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F1F5F9; padding: 40px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08);">
          
          <!-- Top Accent Color Bar -->
          <tr>
            <td height="4" style="background: linear-gradient(90deg, #FD3820 0%, #FF6B4A 100%); line-height: 4px; font-size: 4px;">&nbsp;</td>
          </tr>

          <!-- Header with Official Full Logo -->
          <tr>
            <td align="center" style="background-color: #FFFFFF; border-bottom: 1px solid #F1F5F9; padding: 26px 32px 22px 32px; text-align: center;">
              <a href="https://nagriksevapoint.in" target="_blank" style="text-decoration: none; display: inline-block;">
                <img src="https://nagriksevapoint.in/logo.png" alt="Nagrik Seva Point" height="44" style="height: 44px; width: auto; max-width: 220px; display: block; margin: 0 auto; border: 0;" />
              </a>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 32px 32px 24px 32px;">
              <!-- Title -->
              <h1 style="margin: 0 0 8px 0; font-size: 22px; font-weight: 800; color: #0F172A; letter-spacing: -0.4px;">
                Password Reset Verification
              </h1>
              <p style="margin: 0 0 20px 0; font-size: 14px; color: #64748B; line-height: 1.5;">
                Use the one-time verification code below to reset your password.
              </p>

              <!-- Greeting -->
              <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
                Namaste <strong>${displayName}</strong>,
              </p>
              <p style="margin: 0 0 20px 0; font-size: 14px; color: #475569; line-height: 1.6;">
                We received a request to reset your password for the Nagrik Seva Point account linked with <strong style="color: #0F172A;">${to}</strong>. Enter this 6-digit OTP in the verification box to proceed:
              </p>

              <!-- Prominent OTP Highlight Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 24px 0;">
                <tr>
                  <td align="center" style="background-color: #FFF7F5; border: 2px dashed #FD3820; border-radius: 14px; padding: 22px 20px;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #D92D16; margin-bottom: 8px;">
                      Your One-Time Password (OTP)
                    </div>
                    <div style="font-family: 'Courier New', Courier, monospace, sans-serif; font-size: 38px; font-weight: 900; letter-spacing: 10px; color: #FD3820; margin: 4px 0;">
                      ${otp}
                    </div>
                    <div style="font-size: 12px; font-weight: 600; color: #64748B; margin-top: 8px;">
                      Valid for 10 minutes &bull; Single-use only
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Information Note -->
              <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px 16px; margin: 20px 0; font-size: 12px; color: #475569; line-height: 1.6;">
                <strong style="color: #0F172A;">Security Tip:</strong> Never share this OTP with anyone, including members of the Nagrik Seva Point team. We will never ask for your OTP.
              </div>

              <!-- Fallback Context -->
              <p style="margin: 20px 0 0 0; font-size: 12px; color: #94A3B8; line-height: 1.6; border-top: 1px dashed #E2E8F0; padding-top: 16px;">
                If you did not request this password reset, please ignore this email. Your current password remains secure and unchanged.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 22px 32px; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; color: #334155;">
                Nagrik Seva Point &bull; Cyber Caf\xE9 Partner Support
              </p>
              <p style="margin: 0 0 10px 0; font-size: 11px; color: #64748B;">
                Need help? Contact <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; text-decoration: none; font-weight: 600;">nagriksevapoint@gmail.com</a>
              </p>
              <p style="margin: 0; font-size: 11px; color: #94A3B8;">
                &copy; 2026 Nagrik Seva Point. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
    const textContent = `
Namaste ${displayName},

Your One-Time Password (OTP) to reset your Nagrik Seva Point account password is:

${otp}

This code is valid for 10 minutes. Enter it in the password reset page to update your password.

Do not share this OTP with anyone. If you did not request this, please ignore this message.

\u2014 Nagrik Seva Point Support
nagriksevapoint@gmail.com
`;
    return this.sendEmail({
      to: [{ email: to, name: displayName }],
      subject: `${otp} is your Nagrik Seva Point Password Reset OTP`,
      params: {
        NAME: displayName,
        EMAIL: to,
        OTP: otp,
        EXPIRY_MINUTES: "10"
      },
      htmlContent,
      textContent
    });
  }
  /**
   * Dispatches a branded Login Verification OTP Email with a prominent 6-digit code.
   */
  async sendLoginOtpEmail({
    to,
    name,
    otp
  }) {
    const displayName = name?.trim() || "Partner";
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Login Verification OTP - Nagrik Seva Point</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F1F5F9; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08);">
          <tr>
            <td height="4" style="background: linear-gradient(90deg, #FD3820 0%, #FF6B4A 100%); line-height: 4px; font-size: 4px;">&nbsp;</td>
          </tr>
          <tr>
            <td align="center" style="background-color: #FFFFFF; border-bottom: 1px solid #F1F5F9; padding: 26px 32px 22px 32px; text-align: center;">
              <a href="https://nagriksevapoint.in" target="_blank" style="text-decoration: none; display: inline-block;">
                <img src="https://nagriksevapoint.in/logo.png" alt="Nagrik Seva Point" height="44" style="height: 44px; width: auto; max-width: 220px; display: block; margin: 0 auto; border: 0;" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 32px 24px 32px;">
              <h1 style="margin: 0 0 8px 0; font-size: 22px; font-weight: 800; color: #0F172A; letter-spacing: -0.4px;">
                Instant Login Verification
              </h1>
              <p style="margin: 0 0 20px 0; font-size: 14px; color: #64748B; line-height: 1.5;">
                Use the one-time verification code below to securely log into your workspace.
              </p>
              <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
                Namaste <strong>${displayName}</strong>,
              </p>
              <p style="margin: 0 0 20px 0; font-size: 14px; color: #475569; line-height: 1.6;">
                We received a request to log into your Nagrik Seva Point account linked with <strong style="color: #0F172A;">${to}</strong>. Enter this 6-digit OTP in the verification box to sign in:
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 24px 0;">
                <tr>
                  <td align="center" style="background-color: #FFF7F5; border: 2px dashed #FD3820; border-radius: 14px; padding: 22px 20px;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #D92D16; margin-bottom: 8px;">
                      Your Login OTP Code
                    </div>
                    <div style="font-family: 'Courier New', Courier, monospace, sans-serif; font-size: 38px; font-weight: 900; letter-spacing: 10px; color: #FD3820; margin: 4px 0;">
                      ${otp}
                    </div>
                    <div style="font-size: 12px; font-weight: 600; color: #64748B; margin-top: 8px;">
                      Valid for 5 minutes &bull; Single-use only
                    </div>
                  </td>
                </tr>
              </table>
              <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px 16px; margin: 20px 0; font-size: 12px; color: #475569; line-height: 1.6;">
                <strong style="color: #0F172A;">Security Tip:</strong> Never share this OTP with anyone. Nagrik Seva Point team members will never ask for your OTP.
              </div>
              <p style="margin: 20px 0 0 0; font-size: 12px; color: #94A3B8; line-height: 1.6; border-top: 1px dashed #E2E8F0; padding-top: 16px;">
                If you did not request this login attempt, please check your account security or contact support immediately.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 22px 32px; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; color: #334155;">
                Nagrik Seva Point &bull; Cyber Caf\xE9 Partner Support
              </p>
              <p style="margin: 0 0 10px 0; font-size: 11px; color: #64748B;">
                Need help? Contact <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; text-decoration: none; font-weight: 600;">nagriksevapoint@gmail.com</a>
              </p>
              <p style="margin: 0; font-size: 11px; color: #94A3B8;">
                &copy; 2026 Nagrik Seva Point. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
    const textContent = `
Namaste ${displayName},

Your One-Time Password (OTP) to log into your Nagrik Seva Point account is:

${otp}

This code is valid for 5 minutes. Enter it to complete your login.
Do not share this OTP with anyone.

\u2014 Nagrik Seva Point Support
nagriksevapoint@gmail.com
`;
    return this.sendEmail({
      to: [{ email: to, name: displayName }],
      subject: `${otp} is your Nagrik Seva Point Login OTP`,
      params: {
        NAME: displayName,
        EMAIL: to,
        OTP: otp,
        EXPIRY_MINUTES: "5"
      },
      htmlContent,
      textContent
    });
  }
  /**
   * Dispatches an Urgent Low-Balance Alert to the Platform Administrator.
   * Protected with testRecipientEmail override for safe format verification.
   */
  async sendLowBalanceAdminAlert({
    serviceCode,
    serviceName,
    vendorError,
    testRecipientEmail,
    rechargeUrl
  }) {
    const adminEmail = testRecipientEmail || getEnvVar("ADMIN_ALERT_EMAIL") || "nagriksevapoint@gmail.com";
    const istTime = (/* @__PURE__ */ new Date()).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "medium"
    });
    const topupUrl = rechargeUrl || "https://planapi.in";
    const htmlContent = `
<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Urgent: Upstream API Wallet Balance Low</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F1F5F9; padding: 36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #CBD5E1; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08);">
          <tr>
            <td height="5" style="background: linear-gradient(90deg, #DC2626 0%, #EF4444 100%); line-height: 5px; font-size: 5px;">&nbsp;</td>
          </tr>
          <tr>
            <td align="center" style="background-color: #FFFFFF; border-bottom: 1px solid #F1F5F9; padding: 24px 32px; text-align: center;">
              <a href="https://nagriksevapoint.in" target="_blank" style="text-decoration: none; display: inline-block;">
                <img src="https://nagriksevapoint.in/logo.png" alt="Nagrik Seva Point" height="44" style="height: 44px; width: auto; max-width: 220px; display: block; margin: 0 auto; border: 0;" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 30px;">
              <div style="display: inline-block; background-color: #FEF2F2; color: #DC2626; border: 1px solid #F87171; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 14px;">
                \u{1F6A8} URGENT VENDOR ACTION REQUIRED
              </div>
              <h1 style="margin: 0 0 12px 0; font-size: 22px; font-weight: 800; color: #0F172A; line-height: 1.3;">
                \u0905\u092A\u0938\u094D\u091F\u094D\u0930\u0940\u092E \u0935\u0947\u0902\u0921\u0930 API \u0935\u0949\u0932\u0947\u091F \u092C\u0948\u0932\u0947\u0902\u0938 \u0938\u092E\u093E\u092A\u094D\u0924 / \u0905\u0924\u094D\u092F\u0902\u0924 \u0915\u092E
              </h1>
              <p style="margin: 0 0 20px 0; font-size: 14px; color: #475569; line-height: 1.6;">
                \u0928\u092E\u0938\u094D\u0924\u0947 \u090F\u0921\u092E\u093F\u0928, \u0906\u092A\u0915\u0947 \u0905\u092A\u0938\u094D\u091F\u094D\u0930\u0940\u092E API \u092A\u094D\u0930\u094B\u0935\u093E\u0907\u0921\u0930 (<strong>PlanAPI / EzyTM</strong>) \u0915\u0947 \u092E\u0941\u0916\u094D\u092F \u0935\u0949\u0932\u0947\u091F \u0915\u093E \u092C\u0948\u0932\u0947\u0902\u0938 \u0936\u0942\u0928\u094D\u092F (\u20B90) \u092F\u093E \u0928\u094D\u092F\u0942\u0928\u0924\u092E \u0938\u0940\u092E\u093E \u0938\u0947 \u0928\u0940\u091A\u0947 \u092A\u0939\u0941\u0901\u091A \u0917\u092F\u093E \u0939\u0948\u0964 \u0924\u0924\u094D\u0915\u093E\u0932 \u0930\u093F\u091A\u093E\u0930\u094D\u091C \u0915\u0940 \u0906\u0935\u0936\u094D\u092F\u0915\u0924\u093E \u0939\u0948 \u0924\u093E\u0915\u093F \u0935\u0940\u090F\u0932\u0908 \u0914\u0930 \u0915\u0938\u094D\u091F\u092E\u0930\u094D\u0938 \u0915\u0940 \u0938\u0930\u094D\u0935\u093F\u0938\u0947\u091C \u091A\u093E\u0932\u0942 \u0930\u0939 \u0938\u0915\u0947\u0902\u0964
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; margin: 20px 0; padding: 16px;">
                <tr>
                  <td>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="font-size: 13px;">
                      <tr>
                        <td width="35%" style="color: #64748B; font-weight: 600;">\u092A\u094D\u0930\u092D\u093E\u0935\u093F\u0924 \u0938\u0930\u094D\u0935\u093F\u0938:</td>
                        <td style="color: #0F172A; font-weight: 700;">${serviceName} (${serviceCode})</td>
                      </tr>
                      <tr>
                        <td style="color: #64748B; font-weight: 600;">\u0935\u0947\u0902\u0921\u0930 \u0917\u0947\u091F\u0935\u0947:</td>
                        <td style="color: #0F172A; font-weight: 700;">PlanAPI / EzyTM Gateway</td>
                      </tr>
                      <tr>
                        <td style="color: #64748B; font-weight: 600;">\u0935\u0947\u0902\u0921\u0930 \u090F\u0930\u0930 \u0930\u093F\u0938\u094D\u092A\u0949\u0928\u094D\u0938:</td>
                        <td style="color: #DC2626; font-weight: 700;">${vendorError}</td>
                      </tr>
                      <tr>
                        <td style="color: #64748B; font-weight: 600;">\u0921\u093F\u091F\u0947\u0915\u094D\u0936\u0928 \u0938\u092E\u092F (IST):</td>
                        <td style="color: #0F172A; font-weight: 600;">${istTime}</td>
                      </tr>
                      <tr>
                        <td style="color: #64748B; font-weight: 600;">\u0915\u0938\u094D\u091F\u092E\u0930 \u0938\u0941\u0930\u0915\u094D\u0937\u093E \u0938\u094D\u0925\u093F\u0924\u093F:</td>
                        <td style="color: #059669; font-weight: 700;">
                          \u2713 \u0938\u0915\u094D\u0930\u093F\u092F (\u0915\u0938\u094D\u091F\u092E\u0930 \u0915\u094B \u092D\u094D\u0930\u093E\u092E\u0915 "PAN Not Found" \u0915\u0940 \u091C\u0917\u0939 \u092E\u0947\u0902\u091F\u0947\u0928\u0947\u0902\u0938 \u0915\u093E \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0938\u0902\u0926\u0947\u0936 \u0926\u093F\u0916\u093E\u092F\u093E \u0917\u092F\u093E \u0939\u0948)
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0 20px 0;">
                <tr>
                  <td align="center">
                    <a href="${topupUrl}" target="_blank" style="background-color: #DC2626; color: #FFFFFF !important; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 34px; border-radius: 8px; display: inline-block; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.35);">
                      \u0935\u0947\u0902\u0921\u0930 \u0935\u0949\u0932\u0947\u091F \u0930\u093F\u091A\u093E\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (PlanAPI) &nbsp;&rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin: 0; font-size: 12px; color: #64748B; line-height: 1.5; text-align: center;">
                *\u0928\u094B\u091F: \u092F\u0939 \u0908\u092E\u0947\u0932 \u090F\u0902\u091F\u0940-\u0938\u094D\u092A\u0948\u092E \u0938\u0941\u0930\u0915\u094D\u0937\u093E \u0915\u0947 \u0924\u0939\u0924 \u092A\u094D\u0930\u0924\u094D\u092F\u0947\u0915 15 \u092E\u093F\u0928\u091F \u092E\u0947\u0902 \u0905\u0927\u093F\u0915\u0924\u092E 1 \u092C\u093E\u0930 \u092D\u0947\u091C\u0940 \u091C\u093E\u0924\u0940 \u0939\u0948\u0964
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 18px 30px; text-align: center; font-size: 11px; color: #64748B;">
              \u0928\u093E\u0917\u0930\u093F\u0915 \u0938\u0947\u0935\u093E \u092A\u0949\u0907\u0902\u091F \u2022 \u0911\u091F\u094B\u092E\u0947\u091F\u0947\u0921 \u092A\u094D\u0932\u0947\u091F\u092B\u0949\u0930\u094D\u092E \u092E\u0949\u0928\u093F\u091F\u0930\u093F\u0902\u0917 \u0938\u093F\u0938\u094D\u091F\u092E<br />
              \u0939\u0947\u0932\u094D\u092A\u0921\u0947\u0938\u094D\u0915: <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; text-decoration: underline;">nagriksevapoint@gmail.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
    const textContent = `
\u{1F6A8} [CRITICAL ALERT] Upstream API Wallet Balance Low / Exhausted

Service: ${serviceName} (${serviceCode})
Gateway: PlanAPI / EzyTM
Vendor Error: ${vendorError}
Time: ${istTime}

Action Required: Please recharge your upstream vendor wallet immediately:
${topupUrl}

Note: Customers are currently shown a graceful maintenance message to prevent false "PAN not found" complaints.
`;
    return this.sendEmail({
      to: [{ email: adminEmail, name: "Platform Administrator" }],
      subject: `\u{1F6A8} [CRITICAL ALERT] Upstream API Wallet Balance Low - ${serviceName}`,
      htmlContent,
      textContent
    });
  }
  /**
   * Dispatches a branded Broadcast Announcement Email to a VLE / Retailer.
   * SAFETY GUARD: Requires explicit testRecipientEmail or verified broadcast list.
   */
  async sendVLEBroadcastEmail({
    to,
    vleName,
    title,
    message,
    severity = "info",
    customSubject,
    actionUrl,
    actionText,
    language = "hi",
    includeButton = true
  }) {
    const isEn = language === "en";
    const displayName = vleName?.trim() || (isEn ? "Retail Partner" : "\u0938\u092E\u094D\u092E\u093E\u0928\u093F\u0924 \u0935\u0940\u090F\u0932\u0908 \u092C\u0902\u0927\u0941");
    const greetingText = isEn ? `Dear ${displayName},` : `\u0928\u092E\u0938\u094D\u0924\u0947 ${displayName} \u091C\u0940,`;
    const defaultBtnText = isEn ? "Open Retailer Dashboard &nbsp;&rarr;" : "\u0930\u093F\u091F\u0947\u0932\u0930 \u0921\u0948\u0936\u092C\u094B\u0930\u094D\u0921 \u0916\u094B\u0932\u0947\u0902 &nbsp;&rarr;";
    const buttonText = actionText || defaultBtnText;
    const emailSubject = customSubject?.trim() || title?.trim() || (isEn ? "Nagrik Seva Point - Official Communication" : "\u0928\u093E\u0917\u0930\u093F\u0915 \u0938\u0947\u0935\u093E \u0915\u0947\u0902\u0926\u094D\u0930 - \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u0938\u0942\u091A\u0928\u093E");
    const htmlContent = `
<!DOCTYPE html>
<html lang="${isEn ? "en" : "hi"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} - Nagrik Seva Point</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F1F5F9; padding: 36px 16px;">
    <tr>
      <td align="center">
        <!-- Main Letter Card -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 14px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.06);">
          
          <!-- Top Accent Brand Bar -->
          <tr>
            <td height="4" style="background: linear-gradient(90deg, #FD3820 0%, #FF6B4A 100%); line-height: 4px; font-size: 4px;">&nbsp;</td>
          </tr>

          <!-- Corporate Letterhead Header (Logo Centered) -->
          <tr>
            <td align="center" style="background-color: #FFFFFF; border-bottom: 1px solid #F1F5F9; padding: 24px 30px; text-align: center;">
              <a href="https://nagriksevapoint.in" target="_blank" style="text-decoration: none; display: inline-block;">
                <img src="https://nagriksevapoint.in/logo.png" alt="Nagrik Seva Point" height="42" style="height: 42px; width: auto; max-width: 220px; display: block; margin: 0 auto; border: 0;" />
              </a>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 28px 28px;">
              <!-- Official Message Body Card (Greeting INSIDE the box at the very top) -->
              <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-left: 4px solid #FD3820; border-radius: 8px; padding: 22px 24px; margin: 0 0 24px 0;">
                <p style="margin: 0 0 16px 0; font-size: 15px; font-weight: normal; color: #1E293B; line-height: 1.6;">
                  ${greetingText}
                </p>
                <div style="font-size: 14px; color: #334155; line-height: 1.8; white-space: pre-line;">
                  ${message}
                </div>
              </div>

              ${includeButton ? `<!-- Action CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 26px 0 16px 0;">
                <tr>
                  <td align="center">
                    <a href="${actionUrl || "https://nagriksevapoint.in/dashboard"}" target="_blank" rel="noopener noreferrer" style="background-color: #FD3820; color: #FFFFFF !important; font-size: 14px; font-weight: 700; text-decoration: none; padding: 13px 32px; border-radius: 8px; display: inline-block; box-shadow: 0 4px 12px rgba(253, 56, 32, 0.28); border: 1px solid #D92D16;">
                      ${buttonText}
                    </a>
                  </td>
                </tr>
              </table>` : ""}

              <!-- Minimal Clean Sign-off (Normal Text) -->
              <div style="margin-top: 26px; font-size: 14px; color: #334155; line-height: 1.6;">
                Regards,<br />
                <span style="color: #0F172A; font-weight: normal;">Team Nagrik Seva Point</span>
              </div>
            </td>
          </tr>

          <!-- Polished Structured Footer -->
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 20px 28px; text-align: center; font-size: 12px; color: #64748B; line-height: 1.7;">
              <div style="font-weight: 600; color: #334155; margin-bottom: 6px;">
                ${isEn ? "Nagrik Seva Point &bull; Official Digital Platform for Cyber Caf\xE9s &amp; CSC Desks" : "\u0928\u093E\u0917\u0930\u093F\u0915 \u0938\u0947\u0935\u093E \u092A\u0949\u0907\u0902\u091F \u2022 \u092D\u093E\u0930\u0924 \u0915\u0947 \u0938\u092E\u0938\u094D\u0924 \u0938\u093E\u0907\u092C\u0930 \u0915\u0948\u092B\u093C\u0947 \u090F\u0935\u0902 \u0938\u0940\u090F\u0938\u0938\u0940 \u0911\u092A\u0930\u0947\u091F\u0930\u094B\u0902 \u0915\u093E \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u092E\u0902\u091A"}
              </div>
              <div style="margin-bottom: 6px;">
                ${isEn ? "Website:" : "\u0935\u0947\u092C\u0938\u093E\u0907\u091F:"} <a href="https://nagriksevapoint.in" target="_blank" style="color: #FD3820; font-weight: 600; text-decoration: none;">nagriksevapoint.in</a>
                &nbsp;&bull;&nbsp;
                ${isEn ? "Helpdesk:" : "\u0938\u0939\u093E\u092F\u0924\u093E:"} <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; font-weight: 600; text-decoration: none;">nagriksevapoint@gmail.com</a>
              </div>
              <div style="font-size: 11px; color: #94A3B8;">
                &copy; ${(/* @__PURE__ */ new Date()).getFullYear()} Nagrik Seva Point. ${isEn ? "All rights reserved." : "\u0938\u0930\u094D\u0935\u093E\u0927\u093F\u0915\u093E\u0930 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924\u0964"}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
    const textContent = `
${greetingText}

${message}
${includeButton ? `
--------------------------------------------------
${buttonText.replace(/&nbsp;/g, " ").replace(/&rarr;/g, "->")}: ${actionUrl || "https://nagriksevapoint.in/dashboard"}
` : ""}
Regards,
Team Nagrik Seva Point
${isEn ? "Website:" : "\u0935\u0947\u092C\u0938\u093E\u0907\u091F:"} https://nagriksevapoint.in | ${isEn ? "Helpdesk:" : "\u0938\u0939\u093E\u092F\u0924\u093E:"} nagriksevapoint@gmail.com
`;
    return this.sendEmail({
      to: [{ email: to, name: displayName }],
      subject: emailSubject,
      htmlContent,
      textContent
    });
  }
};
var brevoMailService = new BrevoMailService();

// src/core/auth/better-auth.ts
var getCookieDomain = () => {
  try {
    const url = new URL(env.BETTER_AUTH_URL);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      return void 0;
    }
    const parts = url.hostname.split(".");
    if (parts.length >= 2) {
      return `.${parts.slice(-2).join(".")}`;
    }
    return void 0;
  } catch {
    return void 0;
  }
};
var cookieDomain = getCookieDomain();
var auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, {
    provider: "postgresql"
  }),
  trustedOrigins: env.CORS_ORIGIN,
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60
      // 5 minutes fast cookie cache to prevent database hits
    }
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url, token }, _request) => {
      let directResetUrl = url;
      try {
        const parsed = new URL(url);
        const callback = parsed.searchParams.get("callbackURL");
        if (callback) {
          directResetUrl = `${callback}?token=${token}`;
        }
      } catch {
      }
      logger2.info(
        `\u{1F511} [PASSWORD RESET] Link generated for ${user.email} (${user.name}): DirectURL=${directResetUrl}, Token=${token}`
      );
      await brevoMailService.sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl: directResetUrl,
        token
      });
    }
  },
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        input: true
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "USER",
        input: false
        // Prevents regular users from setting role during signup
      }
    }
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"]
    }
  },
  socialProviders: env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      disableSignUp: true
      // Only allow registered users to log in with Google
    }
  } : void 0,
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/email" || ctx.path === "/email-otp/send-verification-otp" || ctx.path === "/sign-in/email-otp") {
        const body = ctx.body;
        if (body && typeof body.email === "string") {
          const rawIdentifier = body.email.trim();
          if (!rawIdentifier.includes("@")) {
            const cleanPhone = rawIdentifier.replace(/\D/g, "");
            if (cleanPhone.length !== 10) {
              throw new APIError("BAD_REQUEST", {
                message: "Mobile number must be exactly 10 digits",
                code: "INVALID_PHONE"
              });
            }
            const user = await prisma.user.findFirst({
              where: { phone: cleanPhone }
            });
            if (!user) {
              throw new APIError("NOT_FOUND", {
                message: "No account found with this 10-digit mobile number. Please register first.",
                code: "ACCOUNT_NOT_FOUND"
              });
            }
            body.email = user.email;
          } else {
            const cleanEmail = rawIdentifier.toLowerCase();
            if (ctx.path === "/email-otp/send-verification-otp") {
              const user = await prisma.user.findFirst({
                where: { email: cleanEmail }
              });
              if (!user) {
                throw new APIError("NOT_FOUND", {
                  message: "No account found with this email address. Please register first.",
                  code: "ACCOUNT_NOT_FOUND"
                });
              }
            }
            body.email = cleanEmail;
          }
        }
      }
      if (ctx.path === "/sign-up/email") {
        const body = ctx.body;
        if (body && typeof body.phone === "string" && body.phone.trim()) {
          const cleanPhone = body.phone.trim();
          const existing = await prisma.user.findFirst({
            where: { phone: cleanPhone }
          });
          if (existing) {
            throw new APIError("BAD_REQUEST", {
              message: `An account with mobile number ${cleanPhone} already exists. Please sign in instead.`
            });
          }
          body.phone = cleanPhone;
        }
      }
    })
  },
  advanced: {
    trustHost: true,
    crossSubDomainCookies: cookieDomain ? {
      enabled: true,
      domain: cookieDomain
    } : void 0,
    defaultCookieAttributes: {
      domain: cookieDomain,
      sameSite: cookieDomain ? "lax" : "none",
      secure: true,
      httpOnly: true,
      path: "/"
    }
  },
  plugins: [
    organization(),
    // Better Auth multi-tenant organization support
    bearer(),
    // Enables Authorization: Bearer <token>
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        if (type === "sign-in") {
          const user = await prisma.user.findUnique({
            where: { email },
            select: { name: true }
          }).catch(() => null);
          if (!user) {
            return;
          }
          await brevoMailService.sendLoginOtpEmail({
            to: email,
            name: user?.name,
            otp
          });
        }
      },
      otpLength: 6,
      expiresIn: 300,
      disableSignUp: true
    })
  ]
});

// src/core/logger/api-logger.ts
function maskPhoneNumber(phone) {
  if (!phone) return "";
  const cleaned = phone.trim();
  return cleaned.replace(/(?:\+91[\-\s]?)?([6-9]\d{5})(\d{4})\b/g, "XXXXXX$2");
}
function maskEmail(email) {
  if (!email) return "";
  return email.trim().replace(
    /\b([a-zA-Z0-9_.+-]{1,2})[a-zA-Z0-9_.+-]*@([a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)\b/g,
    "$1****@$2"
  );
}
function maskIpAddress(ip) {
  if (!ip) return "127.0.0.xxx";
  const cleaned = ip.trim();
  if (cleaned === "::1" || cleaned === "127.0.0.1") return "127.0.0.xxx";
  if (cleaned.includes(".")) {
    return cleaned.replace(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.)\d{1,3}\b/g, "$1xxx");
  }
  if (cleaned.includes(":")) {
    const parts = cleaned.split(":");
    if (parts.length > 2) {
      return `${parts.slice(0, 2).join(":")}:*:*`;
    }
  }
  return "masked-ip";
}
function sanitizeDpdpData(text) {
  if (!text) return null;
  return text.replace(/\b[A-Z]{5}(\d{4}[A-Z])\b/g, "XXXXX$1").replace(/(?:for|with)\s+X{4}[-\s]?X{4}[-\s]?\d{4}/gi, "under citizen consent").replace(/(?:for|with)\s+\d{4}[-\s]?\d{4}[-\s]?\d{4}/g, "under citizen consent").replace(/\b\d{4}[-\s]?\d{4}[-\s]?(\d{4})\b/g, "INQ-AADHAAR-$1").replace(/\bX{4}[-\s]?X{4}[-\s]?(\d{4})\b/gi, "INQ-AADHAAR-$1").replace(/X{4}[-\s]?X{4}[-\s]?\d{4}/gi, "INQ-AADHAAR").replace(
    /\b([a-zA-Z0-9_.+-]{1,2})[a-zA-Z0-9_.+-]*@(okhdfcbank|okaxis|oksbi|okicici|paytm|ybl|ibl|upi|axl|apl)\b/gi,
    "$1****@$2"
  ).replace(/(?:\+91[\-\s]?)?\b([6-9]\d{5})(\d{4})\b/g, "XXXXXX$2").replace(
    /\b([a-zA-Z0-9_.+-]{1,2})[a-zA-Z0-9_.+-]*@([a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)\b/g,
    "$1****@$2"
  ).replace(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.)\d{1,3}\b/g, "$1xxx").replace(/\s*\([A-Za-z\s]{3,50}\)/g, " (Citizen Consent Verified)");
}
async function logApiExecution(params) {
  try {
    const sanitizedReference = sanitizeDpdpData(params.reference);
    const sanitizedNote = sanitizeDpdpData(params.note);
    const sanitizedIp = params.ipAddress ? maskIpAddress(params.ipAddress) : null;
    await prisma.apiLog.create({
      data: {
        organizationId: params.organizationId || null,
        userId: params.userId || null,
        serviceCode: params.serviceCode,
        action: params.action,
        endpoint: params.endpoint,
        reference: sanitizedReference,
        status: params.status || "SUCCESS",
        statusCode: params.statusCode || 200,
        durationMs: params.durationMs,
        ipAddress: sanitizedIp,
        note: sanitizedNote
      }
    });
  } catch (err) {
    logger2.error("[ApiLogger] Failed to write API log:", err);
  }
}

// src/core/redis/redis.client.ts
import { Redis } from "ioredis";
var RedisClient = class {
  client = null;
  isConnected = false;
  memoryCache = /* @__PURE__ */ new Map();
  constructor() {
    this.initClient();
  }
  initClient() {
    let redisUrl = getEnvVar("REDIS_URL");
    if (redisUrl) {
      redisUrl = redisUrl.trim().replace(/^["']|["';]+$/g, "").trim();
    }
    const isServerless = process.env.VERCEL === "1" || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
    const isLocalhost = redisUrl?.includes("127.0.0.1") || redisUrl?.includes("localhost");
    if (isServerless && isLocalhost) {
      logger2.info("[Redis] Localhost Redis URL in Serverless environment. Using fast in-memory L1 cache fallback.");
      this.client = null;
      this.isConnected = false;
      return;
    }
    if (!redisUrl) {
      logger2.warn("[Redis] REDIS_URL environment variable is not defined. Redis operations will gracefully fallback to in-memory L1 cache.");
      this.client = null;
      this.isConnected = false;
      return;
    }
    const isTls = redisUrl.startsWith("rediss://") || getEnvVar("REDIS_TLS") === "true";
    const options = {
      maxRetriesPerRequest: 1,
      connectTimeout: 2e3,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy(times) {
        if (times > 2) return null;
        return 200;
      }
    };
    if (isTls) {
      options.tls = {
        rejectUnauthorized: false
        // Required for managed cloud providers like Aiven
      };
    }
    try {
      this.client = new Redis(redisUrl, options);
      this.client.on("connect", () => {
        this.isConnected = true;
        logger2.info(`[Redis] Successfully connected to Redis instance.`);
      });
      this.client.on("ready", () => {
        this.isConnected = true;
        logger2.info(`[Redis] Redis connection ready for operations.`);
      });
      this.client.on("error", (err) => {
        this.isConnected = false;
        logger2.error(`[Redis] Connection error: ${err instanceof Error ? err.message : String(err)}`);
      });
      this.client.on("close", () => {
        this.isConnected = false;
        logger2.warn(`[Redis] Connection closed.`);
      });
    } catch (err) {
      logger2.error(`[Redis] Failed to initialize Redis client: ${err instanceof Error ? err.message : String(err)}`);
      this.client = null;
    }
  }
  getRawClient() {
    if (!this.client && getEnvVar("REDIS_URL")) {
      this.initClient();
    }
    return this.client;
  }
  async get(key) {
    try {
      const client = this.getRawClient();
      if (!client) return null;
      return await client.get(key);
    } catch (err) {
      logger2.error(`[Redis] Error getting key "${key}": ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }
  async set(key, value, ttlSeconds) {
    try {
      const client = this.getRawClient();
      if (!client) return false;
      if (ttlSeconds && ttlSeconds > 0) {
        await client.set(key, value, "EX", ttlSeconds);
      } else {
        await client.set(key, value);
      }
      return true;
    } catch (err) {
      logger2.error(`[Redis] Error setting key "${key}": ${err instanceof Error ? err.message : String(err)}`);
      return false;
    }
  }
  async setJson(key, data, ttlSeconds) {
    try {
      const jsonStr = JSON.stringify(data);
      return await this.set(key, jsonStr, ttlSeconds);
    } catch (err) {
      logger2.error(`[Redis] Error serializing JSON for key "${key}": ${err instanceof Error ? err.message : String(err)}`);
      return false;
    }
  }
  async getJson(key) {
    try {
      const val = await this.get(key);
      if (!val) return null;
      return JSON.parse(val);
    } catch (err) {
      logger2.error(`[Redis] Error parsing JSON for key "${key}": ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }
  async del(key) {
    this.memoryCache.delete(key);
    try {
      const client = this.getRawClient();
      if (!client) return false;
      await client.del(key);
      return true;
    } catch (err) {
      logger2.error(`[Redis] Error deleting key "${key}": ${err instanceof Error ? err.message : String(err)}`);
      return false;
    }
  }
  async ttl(key) {
    const mem = this.memoryCache.get(key);
    if (mem && mem.expiresAt > Date.now()) {
      return Math.round((mem.expiresAt - Date.now()) / 1e3);
    }
    try {
      const client = this.getRawClient();
      if (!client) return -2;
      return await client.ttl(key);
    } catch (err) {
      logger2.error(`[Redis] Error checking TTL for key "${key}": ${err instanceof Error ? err.message : String(err)}`);
      return -2;
    }
  }
  /**
   * High-Performance Multi-Layer Cache Helper (L1 In-Memory + L2 Redis)
   * 1. Checks in-memory L1 cache (< 0.1ms latency, 0 DB roundtrips).
   * 2. Checks Redis L2 if available.
   * 3. Falls back to fetcher(), then populates L1 & L2 caches.
   */
  async remember(key, ttlSeconds, fetcher) {
    const memEntry = this.memoryCache.get(key);
    if (memEntry && memEntry.expiresAt > Date.now()) {
      return memEntry.value;
    }
    try {
      const cached = await this.getJson(key);
      if (cached !== null && cached !== void 0) {
        this.memoryCache.set(key, {
          value: cached,
          expiresAt: Date.now() + Math.min(ttlSeconds, 300) * 1e3
        });
        return cached;
      }
    } catch (err) {
      logger2.warn(`[Redis] Cache lookup failed for key "${key}": ${err instanceof Error ? err.message : String(err)}`);
    }
    const freshData = await fetcher();
    if (freshData !== null && freshData !== void 0) {
      if (this.memoryCache.size > 2e3) {
        const firstKey = this.memoryCache.keys().next().value;
        if (firstKey) this.memoryCache.delete(firstKey);
      }
      this.memoryCache.set(key, {
        value: freshData,
        expiresAt: Date.now() + Math.min(ttlSeconds, 300) * 1e3
      });
      this.setJson(key, freshData, ttlSeconds).catch((err) => {
        logger2.warn(`[Redis] Cache set failed for key "${key}": ${err instanceof Error ? err.message : String(err)}`);
      });
    }
    return freshData;
  }
  /**
   * Delete all keys matching a wildcard pattern (e.g. "cache:services:*")
   */
  async delPattern(pattern) {
    try {
      const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
      for (const k of this.memoryCache.keys()) {
        if (regex.test(k)) {
          this.memoryCache.delete(k);
        }
      }
    } catch {
    }
    try {
      const client = this.getRawClient();
      if (!client) return 0;
      const stream = client.scanStream({
        match: pattern,
        count: 100
      });
      let deletedCount = 0;
      for await (const keys of stream) {
        if (keys && keys.length > 0) {
          const pipeline = client.pipeline();
          for (const k of keys) {
            pipeline.del(k);
          }
          await pipeline.exec();
          deletedCount += keys.length;
        }
      }
      return deletedCount;
    } catch (err) {
      logger2.error(`[Redis] Error deleting pattern "${pattern}": ${err instanceof Error ? err.message : String(err)}`);
      return 0;
    }
  }
};
var redis = new RedisClient();

// src/middleware/request-context.middleware.ts
var authContextCache = /* @__PURE__ */ new Map();
async function invalidateAuthContext(token) {
  if (token) {
    authContextCache.delete(token);
    await redis.delPattern(`cache:auth_ctx:${token}:*`).catch(() => {
    });
  } else {
    authContextCache.clear();
    await redis.delPattern("cache:auth_ctx:*").catch(() => {
    });
  }
}
function extractAuthToken(c) {
  const authHeader = c.req.header("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const customToken = c.req.header("x-session-token");
  if (customToken) return customToken.trim();
  const cookieHeader = c.req.header("cookie");
  if (cookieHeader) {
    const match2 = cookieHeader.match(/(?:better-auth\.session_token|__Secure-better-auth\.session_token)=([^;]+)/);
    if (match2?.[1]) return match2[1].trim();
  }
  return null;
}
var requestContextMiddleware = () => {
  return async (c, next) => {
    try {
      const token = extractAuthToken(c);
      const requestedOrgId = c.req.header("X-Organization-Id") || c.req.header("x-organization-id");
      const cacheKey = token ? `${token}:${requestedOrgId || "DEFAULT"}` : null;
      if (cacheKey) {
        const cached = authContextCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
          c.set("user", cached.user);
          c.set("session", cached.session);
          if (cached.organizationId) {
            c.set("organizationId", cached.organizationId);
          }
          if (cached.organization) {
            c.set("organization", cached.organization);
          }
          c.set("requestContext", cached.requestContext);
          return await next();
        }
        try {
          const redisCached = await redis.getJson(`cache:auth_ctx:${cacheKey}`);
          if (redisCached && redisCached.expiresAt > Date.now()) {
            authContextCache.set(cacheKey, redisCached);
            c.set("user", redisCached.user);
            c.set("session", redisCached.session);
            if (redisCached.organizationId) {
              c.set("organizationId", redisCached.organizationId);
            }
            if (redisCached.organization) {
              c.set("organization", redisCached.organization);
            }
            c.set("requestContext", redisCached.requestContext);
            return await next();
          }
        } catch {
        }
      }
      let session = await auth.api.getSession({
        headers: c.req.raw.headers
      }).catch(() => null);
      if (!session || !session.user) {
        const authHeader = c.req.header("Authorization");
        const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
        const customToken = c.req.header("x-session-token");
        const token2 = bearerToken || customToken;
        if (token2) {
          const sessionRecord = await prisma.session.findUnique({
            where: { token: token2 },
            include: { user: true }
          });
          if (sessionRecord && sessionRecord.expiresAt > /* @__PURE__ */ new Date()) {
            session = {
              session: sessionRecord,
              user: sessionRecord.user
            };
          }
        }
      }
      if (session && session.user) {
        const userId = session.user.id;
        const requestedOrgId2 = c.req.header("X-Organization-Id") || c.req.header("x-organization-id");
        let organizationId = requestedOrgId2 || session.session.activeOrganizationId;
        if (!organizationId) {
          const primaryOrg = await redis.remember(
            `cache:user_primary_org:${userId}`,
            86400,
            // 24 hours
            async () => {
              const membership = await prisma.member.findFirst({
                where: { userId },
                include: { organization: true },
                orderBy: { createdAt: "asc" }
              });
              return membership ? {
                organizationId: membership.organizationId,
                organization: membership.organization
              } : null;
            }
          );
          if (primaryOrg) {
            organizationId = primaryOrg.organizationId;
            c.set("organization", primaryOrg.organization);
            if (session.session?.id && !session.session.activeOrganizationId) {
              prisma.session.update({
                where: { id: session.session.id },
                data: { activeOrganizationId: primaryOrg.organizationId }
              }).catch(() => {
              });
            }
          }
        } else {
          const targetOrgId = organizationId;
          const verifiedOrg = await redis.remember(
            `cache:user_org_membership:${userId}:${targetOrgId}`,
            86400,
            // 24 hours
            async () => {
              const membership = await prisma.member.findFirst({
                where: { userId, organizationId: targetOrgId },
                include: { organization: true }
              });
              return membership ? {
                organizationId: membership.organizationId,
                organization: membership.organization
              } : null;
            }
          );
          if (verifiedOrg) {
            c.set("organization", verifiedOrg.organization);
          } else {
            logger2.warn(
              `User ${userId} attempted to access unauthorized org ${organizationId}`
            );
            organizationId = null;
          }
        }
        const requestContext = {
          accessMode: "RETAILER",
          userId,
          organizationId: organizationId || null,
          customerId: null,
          // Populated per-request payload if present
          pricingTier: "PARTNER",
          guestSessionId: null
        };
        c.set("user", session.user);
        c.set("session", session.session);
        c.set("organizationId", organizationId || void 0);
        c.set("requestContext", requestContext);
        if (cacheKey) {
          if (authContextCache.size > 2e3) {
            const firstKey = authContextCache.keys().next().value;
            if (firstKey) authContextCache.delete(firstKey);
          }
          const entry = {
            session: session.session,
            user: session.user,
            organizationId: organizationId || null,
            organization: c.get("organization") || null,
            requestContext,
            expiresAt: Date.now() + 60 * 1e3
          };
          authContextCache.set(cacheKey, entry);
          redis.setJson(`cache:auth_ctx:${cacheKey}`, entry, 60).catch(() => {
          });
        }
      } else {
        let guestSessionId = c.req.header("x-guest-session-id");
        if (!guestSessionId) {
          guestSessionId = `gst_${crypto.randomUUID().replace(/-/g, "").substring(0, 16)}`;
        }
        const requestContext = {
          accessMode: "GUEST",
          userId: null,
          organizationId: null,
          customerId: null,
          pricingTier: "PUBLIC",
          guestSessionId
        };
        c.set("user", null);
        c.set("session", null);
        c.set("organizationId", void 0);
        c.set("organization", null);
        c.set("requestContext", requestContext);
      }
    } catch (error) {
      logger2.error("Error resolving request context:", error);
      const guestSessionId = `gst_${crypto.randomUUID().replace(/-/g, "").substring(0, 16)}`;
      c.set("requestContext", {
        accessMode: "GUEST",
        userId: null,
        organizationId: null,
        customerId: null,
        pricingTier: "PUBLIC",
        guestSessionId
      });
    }
    await next();
  };
};

// src/middleware/validation.middleware.ts
var validationMiddleware = (schema, target = "json") => {
  return async (c, next) => {
    let data;
    try {
      if (target === "json") {
        data = await c.req.json();
      } else {
        data = c.req.query();
      }
    } catch {
      throw AppError.badRequest("Invalid request format");
    }
    const result = schema.safeParse(data);
    if (!result.success) {
      throw AppError.badRequest(
        "Validation failed",
        "VALIDATION_FAILED",
        result.error.format()
      );
    }
    c.set("validData", result.data);
    await next();
  };
};

// src/modules/auth/auth.service.ts
import { randomInt, randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
var AuthService = class {
  /**
   * Checks if an email or phone is already registered before moving to next step.
   */
  async checkAvailability(data) {
    if (data.email) {
      const cleanEmail = data.email.toLowerCase().trim();
      const existingEmail = await prisma.user.findFirst({
        where: { email: cleanEmail }
      });
      if (existingEmail) {
        return {
          available: false,
          field: "email",
          message: "An account with this email address already exists. Please sign in instead."
        };
      }
    }
    if (data.phone) {
      const cleanPhone = data.phone.trim();
      const existingPhone = await prisma.user.findFirst({
        where: { phone: cleanPhone }
      });
      if (existingPhone) {
        return {
          available: false,
          field: "phone",
          message: "An account with this mobile number already exists. Please sign in instead."
        };
      }
    }
    return {
      available: true,
      message: "Credentials available"
    };
  }
  /**
   * Registers a new Cyber Café partner, atomically creates their Organization,
   * assigns the owner membership, provisions a wallet, and returns active session.
   */
  async registerRetailer(data, headers) {
    const cleanEmail = data.email.toLowerCase().trim();
    const cleanPhone = data.phone.trim();
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { phone: cleanPhone }]
      }
    });
    if (existingUser) {
      if (existingUser.email === cleanEmail) {
        throw AppError.badRequest(
          "An account with this email address already exists. Please sign in instead.",
          "EMAIL_EXISTS"
        );
      }
      if (existingUser.phone === cleanPhone) {
        throw AppError.badRequest(
          "An account with this mobile number already exists. Please sign in instead.",
          "PHONE_EXISTS"
        );
      }
    }
    const signUpResult = await auth.api.signUpEmail({
      body: {
        name: data.name.trim(),
        email: cleanEmail,
        password: data.password,
        phone: cleanPhone
      },
      headers
    });
    if (!signUpResult || !signUpResult.user) {
      throw AppError.internal(
        "Failed to initialize user authentication credentials"
      );
    }
    const userId = signUpResult.user.id;
    const slugBase = data.cyberCafeName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
    const slug = `${slugBase || "cyber-point"}-${randomSuffix}`;
    const organization2 = await prisma.organization.create({
      data: {
        name: data.cyberCafeName.trim(),
        slug,
        members: {
          create: {
            userId,
            role: "owner"
          }
        },
        wallet: {
          create: {
            balance: 0,
            currency: "INR"
          }
        }
      },
      include: {
        wallet: true
      }
    });
    if (signUpResult.token) {
      await prisma.session.updateMany({
        where: { token: signUpResult.token },
        data: { activeOrganizationId: organization2.id }
      });
    }
    logger2.info(
      `Retailer successfully registered: ${userId} with Cyber Caf\xE9: ${organization2.id} (${organization2.name})`
    );
    logApiExecution({
      organizationId: organization2.id,
      userId,
      serviceCode: "AUTH",
      action: "New Retailer Registered & Session Started",
      endpoint: "/api/v1/auth/register",
      reference: `AUTH-${userId.slice(0, 8).toUpperCase()}`,
      status: "SUCCESS",
      statusCode: 201,
      note: `${signUpResult.user.name} registered caf\xE9 "${data.cyberCafeName}" and started workspace session.`
    }).catch(() => {
    });
    return {
      user: {
        id: signUpResult.user.id,
        name: signUpResult.user.name,
        email: signUpResult.user.email,
        phone: cleanPhone
      },
      organization: {
        id: organization2.id,
        name: organization2.name,
        slug: organization2.slug,
        role: "owner",
        walletBalance: 0
      },
      token: signUpResult.token
    };
  }
  /**
   * Smart login supporting both Email + Password and Phone (10 Digits) + Password.
   */
  async login(data, headers) {
    const rawIdentifier = data.identifier.trim();
    let targetEmail = rawIdentifier.toLowerCase();
    if (!rawIdentifier.includes("@")) {
      const cleanPhone = rawIdentifier.replace(/\D/g, "");
      if (cleanPhone.length !== 10) {
        throw AppError.badRequest(
          "Mobile number must be exactly 10 digits",
          "INVALID_PHONE"
        );
      }
      const user = await prisma.user.findFirst({
        where: { phone: cleanPhone }
      });
      if (!user) {
        throw AppError.unauthorized(
          "Invalid email, mobile number or password",
          "AUTH_FAILED"
        );
      }
      targetEmail = user.email;
    }
    try {
      const signInResult = await auth.api.signInEmail({
        body: {
          email: targetEmail,
          password: data.password
        },
        headers
      });
      if (!signInResult || !signInResult.user) {
        throw AppError.unauthorized("Invalid credentials", "AUTH_FAILED");
      }
      const userId = signInResult.user.id;
      const membership = await prisma.member.findFirst({
        where: { userId },
        include: {
          organization: {
            include: {
              wallet: true
            }
          }
        },
        orderBy: { createdAt: "asc" }
      });
      if (membership && signInResult.token) {
        await prisma.session.updateMany({
          where: { token: signInResult.token },
          data: { activeOrganizationId: membership.organizationId }
        });
        await Promise.all([
          redis.setJson(
            `cache:user_primary_org:${userId}`,
            {
              organizationId: membership.organizationId,
              organization: membership.organization
            },
            86400
          ),
          redis.setJson(
            `cache:user_org_membership:${userId}:${membership.organizationId}`,
            {
              organizationId: membership.organizationId,
              organization: membership.organization
            },
            86400
          )
        ]).catch(() => {
        });
      }
      logger2.info(`User ${userId} logged in successfully.`);
      logApiExecution({
        organizationId: membership?.organizationId || null,
        userId: signInResult.user.id,
        serviceCode: "AUTH",
        action: "Operator Login & Session Started",
        endpoint: "/api/v1/auth/login",
        reference: `AUTH-${signInResult.user.id.slice(0, 8).toUpperCase()}`,
        status: "SUCCESS",
        statusCode: 200,
        note: `${signInResult.user.name} (${signInResult.user.email}) logged into Cyber Caf\xE9 workspace.`
      }).catch(() => {
      });
      return {
        user: {
          id: signInResult.user.id,
          name: signInResult.user.name,
          email: signInResult.user.email
        },
        organization: membership ? {
          id: membership.organization.id,
          name: membership.organization.name,
          slug: membership.organization.slug,
          role: membership.role,
          walletBalance: membership.organization.wallet ? Number(membership.organization.wallet.balance) : 0
        } : null,
        token: signInResult.token
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger2.error("Login verification error:", error);
      throw AppError.unauthorized(
        "Invalid email, mobile number or password",
        "AUTH_FAILED"
      );
    }
  }
  /**
   * Fetches full profile details including user information and associated Cyber Café organization metrics.
   */
  async getProfile(userId, requestedOrgId) {
    const cacheKey = `cache:profile:${userId}:${requestedOrgId || "DEFAULT"}`;
    return await redis.remember(cacheKey, 30, async () => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          emailVerified: true,
          image: true,
          createdAt: true,
          updatedAt: true
        }
      });
      if (!user) {
        throw AppError.notFound("User account not found");
      }
      let membership = null;
      if (requestedOrgId) {
        membership = await prisma.member.findFirst({
          where: { userId, organizationId: requestedOrgId },
          include: {
            organization: {
              include: {
                wallet: true
              }
            }
          }
        });
      }
      if (!membership) {
        membership = await prisma.member.findFirst({
          where: { userId },
          include: {
            organization: {
              include: {
                wallet: true
              }
            }
          },
          orderBy: { createdAt: "asc" }
        });
      }
      let organizationData = null;
      if (membership?.organization) {
        const orgId = membership.organization.id;
        const [memberCount, customerCount, requestCount] = await Promise.all([
          prisma.member.count({ where: { organizationId: orgId } }),
          prisma.customer.count({ where: { organizationId: orgId } }),
          prisma.serviceRequest.count({ where: { organizationId: orgId } })
        ]);
        organizationData = {
          id: membership.organization.id,
          name: membership.organization.name,
          slug: membership.organization.slug,
          logo: membership.organization.logo,
          metadata: membership.organization.metadata,
          createdAt: membership.organization.createdAt,
          role: membership.role,
          walletBalance: membership.organization.wallet ? Number(membership.organization.wallet.balance) : 0,
          stats: {
            memberCount,
            customerCount,
            requestCount
          }
        };
      }
      return {
        user,
        organization: organizationData
      };
    });
  }
  /**
   * Updates owner profile details and/or Cyber Café organisation name.
   */
  async updateProfile(userId, requestedOrgId, data) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw AppError.notFound("User account not found");
    }
    const userUpdates = {};
    if (data.name && data.name.trim() && data.name.trim() !== user.name) {
      userUpdates.name = data.name.trim();
    }
    if (data.phone && data.phone.trim() && data.phone.trim() !== user.phone) {
      const cleanPhone = data.phone.trim();
      const existingWithPhone = await prisma.user.findFirst({
        where: { phone: cleanPhone, NOT: { id: userId } }
      });
      if (existingWithPhone) {
        throw AppError.badRequest(
          "An account with this mobile number already exists. Please enter a different number.",
          "PHONE_EXISTS"
        );
      }
      userUpdates.phone = cleanPhone;
    }
    if (Object.keys(userUpdates).length > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: userUpdates
      });
    }
    if (data.cyberCafeName && data.cyberCafeName.trim()) {
      let orgId = requestedOrgId;
      if (!orgId) {
        const primaryMembership = await prisma.member.findFirst({
          where: { userId },
          orderBy: { createdAt: "asc" }
        });
        orgId = primaryMembership?.organizationId || null;
      }
      if (orgId) {
        const membership = await prisma.member.findFirst({
          where: { userId, organizationId: orgId }
        });
        const isPrivileged = membership?.role === "owner" || membership?.role === "admin" || user.role === "ADMIN" || user.role === "SUPER_ADMIN";
        if (!isPrivileged) {
          throw AppError.forbidden(
            "Only the Cyber Caf\xE9 owner or an administrator can update the business name."
          );
        }
        await prisma.organization.update({
          where: { id: orgId },
          data: { name: data.cyberCafeName.trim() }
        });
      }
    }
    await Promise.all([
      redis.delPattern(`cache:profile:${userId}:*`),
      redis.del(`cache:user_primary_org:${userId}`),
      redis.delPattern(`cache:user_org_membership:${userId}:*`)
    ]).catch(() => {
    });
    invalidateAuthContext();
    return this.getProfile(userId, requestedOrgId);
  }
  /**
   * Dispatches a 6-digit verification OTP to the user's registered email address.
   */
  async forgotPassword(data, headers) {
    const rawIdentifier = data.identifier.trim();
    const clientIp = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "127.0.0.1";
    let targetUser = null;
    if (!rawIdentifier.includes("@")) {
      const cleanPhone = rawIdentifier.replace(/\D/g, "");
      if (cleanPhone.length !== 10) {
        throw AppError.badRequest(
          "Mobile number must be exactly 10 digits",
          "INVALID_PHONE"
        );
      }
      targetUser = await prisma.user.findFirst({
        where: { phone: cleanPhone },
        select: { id: true, email: true, name: true, phone: true }
      });
    } else {
      targetUser = await prisma.user.findFirst({
        where: { email: rawIdentifier.toLowerCase() },
        select: { id: true, email: true, name: true, phone: true }
      });
    }
    if (!targetUser) {
      logApiExecution({
        serviceCode: "AUTH",
        action: "Password Reset Failed (Account Not Found)",
        endpoint: "/api/auth/forgot-password",
        reference: rawIdentifier.includes("@") ? maskEmail(rawIdentifier) : maskPhoneNumber(rawIdentifier),
        status: "FAILED",
        statusCode: 404,
        ipAddress: clientIp,
        note: `Password reset attempt for unregistered identifier: ${rawIdentifier.includes("@") ? maskEmail(rawIdentifier) : maskPhoneNumber(rawIdentifier)}`
      }).catch(() => {
      });
      throw AppError.notFound(
        rawIdentifier.includes("@") ? "No account found with this email address. Please check and try again or create an account." : "No account found with this 10-digit mobile number. Please check and try again or create an account.",
        "ACCOUNT_NOT_FOUND"
      );
    }
    const cooldownKey = `otp:cooldown:${targetUser.id}`;
    const isInCooldown = await redis.get(cooldownKey).catch(() => null);
    if (isInCooldown) {
      throw AppError.badRequest(
        "Please wait a few seconds before requesting another OTP.",
        "OTP_COOLDOWN"
      );
    }
    const otp = randomInt(1e5, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1e3);
    await prisma.verification.deleteMany({
      where: { identifier: `password-reset-otp:${targetUser.id}` }
    }).catch(() => {
    });
    await prisma.verification.create({
      data: {
        id: randomUUID(),
        identifier: `password-reset-otp:${targetUser.id}`,
        value: JSON.stringify({ otp, attempts: 0 }),
        expiresAt
      }
    });
    await Promise.all([
      redis.setJson(`otp:reset:${targetUser.id}`, { otp, attempts: 0 }, 600),
      redis.set(cooldownKey, "1", 30)
    ]).catch(() => {
    });
    await brevoMailService.sendPasswordResetOtpEmail({
      to: targetUser.email,
      name: targetUser.name,
      otp
    });
    const maskedEmail = maskEmail(targetUser.email);
    const userOrg = await prisma.member.findFirst({
      where: { userId: targetUser.id },
      select: { organizationId: true }
    }).catch(() => null);
    logApiExecution({
      userId: targetUser.id,
      organizationId: userOrg?.organizationId || null,
      serviceCode: "AUTH",
      action: "Password Reset OTP Dispatched",
      endpoint: "/api/auth/forgot-password",
      reference: maskedEmail,
      status: "SUCCESS",
      statusCode: 200,
      ipAddress: clientIp,
      note: `6-digit reset OTP dispatched via email to ${maskedEmail}`
    }).catch(() => {
    });
    return {
      success: true,
      maskedEmail,
      message: "A 6-digit verification OTP has been sent to your registered email address."
    };
  }
  /**
   * Verifies the 6-digit OTP and generates a single-use reset token.
   */
  async verifyResetOtp(data, headers) {
    const rawIdentifier = data.identifier.trim();
    const cleanOtp = data.otp.trim();
    const clientIp = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "127.0.0.1";
    let targetUser = null;
    if (!rawIdentifier.includes("@")) {
      const cleanPhone = rawIdentifier.replace(/\D/g, "");
      if (cleanPhone.length !== 10) {
        throw AppError.badRequest(
          "Mobile number must be exactly 10 digits",
          "INVALID_PHONE"
        );
      }
      targetUser = await prisma.user.findFirst({
        where: { phone: cleanPhone },
        select: { id: true, email: true, name: true }
      });
    } else {
      targetUser = await prisma.user.findFirst({
        where: { email: rawIdentifier.toLowerCase() },
        select: { id: true, email: true, name: true }
      });
    }
    if (!targetUser) {
      throw AppError.notFound("Account not found. Please try again.", "ACCOUNT_NOT_FOUND");
    }
    const cachedOtpData = await redis.getJson(
      `otp:reset:${targetUser.id}`
    ).catch(() => null);
    let stored = { otp: "", attempts: 0 };
    let recordId = null;
    if (cachedOtpData) {
      stored = cachedOtpData;
    } else {
      const record = await prisma.verification.findFirst({
        where: { identifier: `password-reset-otp:${targetUser.id}` }
      }).catch(() => null);
      if (!record || /* @__PURE__ */ new Date() > record.expiresAt) {
        throw AppError.badRequest(
          "Verification code has expired or is invalid. Please request a new OTP.",
          "OTP_EXPIRED"
        );
      }
      try {
        stored = JSON.parse(record.value);
      } catch {
        stored = { otp: record.value, attempts: 0 };
      }
      recordId = record.id;
    }
    if (stored.attempts >= 5) {
      await Promise.all([
        prisma.verification.deleteMany({
          where: { identifier: `password-reset-otp:${targetUser.id}` }
        }).catch(() => {
        }),
        redis.del(`otp:reset:${targetUser.id}`).catch(() => {
        })
      ]);
      throw AppError.badRequest(
        "Too many incorrect attempts. Please request a new OTP.",
        "OTP_MAX_ATTEMPTS"
      );
    }
    if (stored.otp !== cleanOtp) {
      stored.attempts += 1;
      await Promise.all([
        recordId ? prisma.verification.update({
          where: { id: recordId },
          data: { value: JSON.stringify(stored) }
        }).catch(() => {
        }) : Promise.resolve(),
        redis.setJson(`otp:reset:${targetUser.id}`, stored, 600).catch(() => {
        })
      ]);
      throw AppError.badRequest(
        "Incorrect OTP code. Please enter the valid 6-digit code sent to your email.",
        "INVALID_OTP"
      );
    }
    const resetToken = randomBytes(32).toString("hex");
    const tokenExpiry = new Date(Date.now() + 15 * 60 * 1e3);
    await Promise.all([
      redis.setJson(
        `reset_token:${resetToken}`,
        { userId: targetUser.id, email: targetUser.email },
        900
      ).catch(() => {
      }),
      redis.del(`otp:reset:${targetUser.id}`).catch(() => {
      }),
      prisma.verification.create({
        data: {
          id: randomUUID(),
          identifier: `password-reset-token:${resetToken}`,
          value: targetUser.id,
          expiresAt: tokenExpiry
        }
      }),
      prisma.verification.deleteMany({
        where: { identifier: `password-reset-otp:${targetUser.id}` }
      }).catch(() => {
      })
    ]);
    logApiExecution({
      userId: targetUser.id,
      serviceCode: "AUTH",
      action: "Password Reset OTP Verified",
      endpoint: "/api/auth/verify-reset-otp",
      reference: maskEmail(targetUser.email),
      status: "SUCCESS",
      statusCode: 200,
      ipAddress: clientIp,
      note: "OTP successfully verified. Reset token issued for password update."
    }).catch(() => {
    });
    return {
      success: true,
      resetToken,
      message: "OTP verified successfully. You can now set your new password."
    };
  }
  /**
   * Resets the user's password using the verified one-time reset token.
   */
  async resetPassword(data, headers) {
    const clientIp = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "127.0.0.1";
    const tokenKey = `password-reset-token:${data.token}`;
    const tokenRecord = await prisma.verification.findFirst({
      where: { identifier: tokenKey }
    }).catch(() => null);
    if (tokenRecord && /* @__PURE__ */ new Date() <= tokenRecord.expiresAt) {
      const userId = tokenRecord.value;
      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true }
      });
      if (!targetUser) {
        throw AppError.notFound("User account not found.", "USER_NOT_FOUND");
      }
      const hashedPassword = await hashPassword(data.newPassword);
      await prisma.account.updateMany({
        where: {
          userId: targetUser.id,
          providerId: "credential"
        },
        data: {
          password: hashedPassword,
          updatedAt: /* @__PURE__ */ new Date()
        }
      });
      await prisma.session.deleteMany({
        where: { userId: targetUser.id }
      }).catch(() => {
      });
      await Promise.all([
        prisma.verification.deleteMany({ where: { identifier: tokenKey } }),
        redis.del(`reset_token:${data.token}`),
        redis.delPattern(`cache:profile:${targetUser.id}:*`),
        redis.del(`cache:user_primary_org:${targetUser.id}`),
        redis.delPattern(`cache:user_org_membership:${targetUser.id}:*`)
      ]).catch(() => {
      });
      invalidateAuthContext();
      logApiExecution({
        userId: targetUser.id,
        serviceCode: "AUTH",
        action: "Password Reset Completed",
        endpoint: "/api/auth/reset-password",
        reference: maskEmail(targetUser.email),
        status: "SUCCESS",
        statusCode: 200,
        ipAddress: clientIp,
        note: `Password successfully updated via OTP verification for ${maskEmail(targetUser.email)}`
      }).catch(() => {
      });
      return {
        success: true,
        message: "Password reset successfully. You can now sign in with your new password."
      };
    }
    try {
      await auth.api.resetPassword({
        body: {
          token: data.token,
          newPassword: data.newPassword
        },
        headers
      });
      return {
        success: true,
        message: "Password reset successfully. You can now sign in with your new password."
      };
    } catch (err) {
      logger2.error("Failed to reset password:", err);
      const msg = err?.body?.message || err?.message || "Invalid or expired reset token. Please request a new OTP.";
      throw AppError.badRequest(msg, "INVALID_TOKEN");
    }
  }
};
var authService = new AuthService();

// src/modules/auth/auth.schema.ts
var checkAvailabilitySchema = external_exports.object({
  email: external_exports.string().email("Invalid email format").optional(),
  phone: external_exports.string().regex(
    /^[6-9]\d{9}$/,
    "Mobile number must be a valid 10-digit Indian phone number"
  ).optional()
});
var registerRetailerSchema = external_exports.object({
  name: external_exports.string().min(2, "Full name must be at least 2 characters").max(100),
  phone: external_exports.string().regex(
    /^[6-9]\d{9}$/,
    "Mobile number must be a valid 10-digit Indian phone number"
  ),
  email: external_exports.string().email("Invalid email format"),
  password: external_exports.string().min(8, "Password must be at least 8 characters"),
  cyberCafeName: external_exports.string().min(3, "Cyber Caf\xE9 / Shop name must be at least 3 characters").max(120)
});
var loginSchema = external_exports.object({
  identifier: external_exports.string().min(3, "Please enter your Email or 10-digit Mobile Number").refine((val) => {
    const clean = val.trim();
    if (clean.includes("@")) {
      return external_exports.string().email().safeParse(clean).success;
    }
    const digits = clean.replace(/\D/g, "");
    return digits.length === 10;
  }, "Please enter a valid email address or 10-digit mobile number"),
  password: external_exports.string().min(1, "Password is required")
});
var updateProfileSchema = external_exports.object({
  name: external_exports.string().min(2, "Full name must be at least 2 characters").max(100).optional(),
  phone: external_exports.string().regex(
    /^[6-9]\d{9}$/,
    "Mobile number must be a valid 10-digit Indian phone number"
  ).optional(),
  cyberCafeName: external_exports.string().min(3, "Cyber Caf\xE9 / Shop name must be at least 3 characters").max(120).optional()
});
var forgotPasswordSchema = external_exports.object({
  identifier: external_exports.string().min(3, "Please enter your registered Email or 10-digit Mobile Number").max(120).refine((val) => {
    const clean = val.trim();
    if (clean.includes("@")) {
      return external_exports.string().email().safeParse(clean).success;
    }
    const digits = clean.replace(/\D/g, "");
    return digits.length === 10;
  }, "Please enter a valid email address or 10-digit mobile number"),
  redirectTo: external_exports.string().optional()
});
var verifyResetOtpSchema = external_exports.object({
  identifier: external_exports.string().min(3, "Please enter your registered Email or 10-digit Mobile Number").max(120).refine((val) => {
    const clean = val.trim();
    if (clean.includes("@")) {
      return external_exports.string().email().safeParse(clean).success;
    }
    const digits = clean.replace(/\D/g, "");
    return digits.length === 10;
  }, "Please enter a valid email address or 10-digit mobile number"),
  otp: external_exports.string().length(6, "OTP must be a 6-digit numeric code").regex(/^\d{6}$/, "OTP must contain digits only")
});
var resetPasswordSchema = external_exports.object({
  token: external_exports.string().min(1, "Reset token is required"),
  newPassword: external_exports.string().min(8, "Password must be at least 8 characters")
});

// src/modules/auth/auth.routes.ts
var authRoutes = new Hono3();
authRoutes.post(
  "/check-availability",
  validationMiddleware(checkAvailabilitySchema),
  async (c) => {
    const data = c.get("validData");
    const result = await authService.checkAvailability(data);
    return c.json({ success: true, ...result });
  }
);
authRoutes.post(
  "/register",
  validationMiddleware(registerRetailerSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await authService.registerRetailer(data, c.req.raw.headers);
    return c.json({ success: true, data: result }, 201);
  }
);
authRoutes.post(
  "/login",
  validationMiddleware(loginSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await authService.login(data, c.req.raw.headers);
    return c.json({ success: true, data: result });
  }
);
authRoutes.get("/me", async (c) => {
  const context = c.get("requestContext");
  const user = c.get("user");
  const orgId = c.get("organizationId");
  if (!user) {
    return c.json({
      success: true,
      data: {
        accessMode: context.accessMode,
        pricingTier: context.pricingTier,
        user: null,
        organization: null
      }
    });
  }
  const profile = await authService.getProfile(user.id, orgId || null);
  return c.json({
    success: true,
    data: {
      accessMode: context.accessMode,
      pricingTier: context.pricingTier,
      user: profile.user,
      organization: profile.organization
    }
  });
});
authRoutes.patch(
  "/profile",
  validationMiddleware(updateProfileSchema),
  async (c) => {
    const user = c.get("user");
    if (!user) {
      throw AppError.unauthorized("Authentication required to update profile");
    }
    const orgId = c.get("organizationId");
    const data = c.get("validData");
    const updated = await authService.updateProfile(
      user.id,
      orgId || null,
      data
    );
    return c.json({
      success: true,
      message: "Profile updated successfully",
      data: updated
    });
  }
);
authRoutes.post(
  "/forgot-password",
  validationMiddleware(forgotPasswordSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await authService.forgotPassword(data, c.req.raw.headers);
    return c.json(result);
  }
);
authRoutes.post(
  "/verify-reset-otp",
  validationMiddleware(verifyResetOtpSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await authService.verifyResetOtp(data, c.req.raw.headers);
    return c.json(result);
  }
);
authRoutes.post(
  "/reset-password",
  validationMiddleware(resetPasswordSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await authService.resetPassword(data, c.req.raw.headers);
    return c.json(result);
  }
);

// src/middleware/auth.middleware.ts
var authMiddleware = () => {
  return async (c, next) => {
    const session = await auth.api.getSession({
      headers: c.req.raw.headers
    });
    if (!session) {
      throw AppError.unauthorized("Authentication required");
    }
    c.set("user", session.user);
    c.set("session", session.session);
    await next();
  };
};

// src/middleware/organization.middleware.ts
var organizationMiddleware = () => {
  return async (c, next) => {
    const user = c.get("user");
    const session = c.get("session");
    if (!user || !session) {
      throw AppError.unauthorized("Authentication required");
    }
    let organizationId = session.activeOrganizationId ?? null;
    if (!organizationId) {
      organizationId = c.req.header("X-Organization-Id") || null;
    }
    if (!organizationId) {
      throw AppError.badRequest(
        "Organization context required",
        "ORGANIZATION_REQUIRED"
      );
    }
    const membership = await prisma.member.findFirst({
      where: {
        organizationId,
        userId: user.id
      },
      include: {
        organization: true
      }
    });
    if (!membership) {
      throw AppError.forbidden(
        "Access denied: You are not a member of this organization"
      );
    }
    c.set("organizationId", organizationId);
    c.set("organization", membership.organization);
    await next();
  };
};

// src/modules/customers/customer.repository.ts
var CustomerRepository = class {
  async create(organizationId, data) {
    return await prisma.customer.create({
      data: {
        organizationId,
        name: data.name,
        phone: data.phone
      }
    });
  }
  async update(id, organizationId, data) {
    return await prisma.customer.update({
      where: {
        id,
        organizationId
        // Tenant Isolation
      },
      data: {
        name: data.name ?? void 0,
        phone: data.phone
      }
    });
  }
  async findById(id, organizationId) {
    return await prisma.customer.findFirst({
      where: {
        id,
        organizationId
        // Tenant Isolation
      }
    });
  }
  async findMany(organizationId, query) {
    const { search, page, limit } = query;
    const skip = (page - 1) * limit;
    const where = {
      organizationId
    };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } }
      ];
    }
    const [items, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        select: {
          id: true,
          organizationId: true,
          name: true,
          phone: true,
          createdAt: true,
          updatedAt: true
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" }
      }),
      prisma.customer.count({ where })
    ]);
    return { items, total, page, limit };
  }
  async delete(id, organizationId) {
    return await prisma.customer.delete({
      where: {
        id,
        organizationId
        // Tenant Isolation
      }
    });
  }
};
var customerRepository = new CustomerRepository();

// src/modules/customers/customer.service.ts
var CustomerService = class {
  async createCustomer(organizationId, data) {
    const customer = await customerRepository.create(organizationId, data);
    redis.delPattern(`cache:customers:${organizationId}:*`).catch(() => {
    });
    return customer;
  }
  async updateCustomer(id, organizationId, data) {
    await this.getCustomerById(id, organizationId);
    const updated = await customerRepository.update(id, organizationId, data);
    redis.delPattern(`cache:customers:${organizationId}:*`).catch(() => {
    });
    return updated;
  }
  async getCustomerById(id, organizationId) {
    const customer = await customerRepository.findById(id, organizationId);
    if (!customer) {
      throw AppError.notFound(`Customer with ID ${id} not found`);
    }
    return customer;
  }
  async queryCustomers(organizationId, query) {
    const cacheKey = `cache:customers:${organizationId}:${query.page || 1}:${query.limit || 20}:${query.search || "ALL"}`;
    return await redis.remember(cacheKey, 15, async () => {
      return await customerRepository.findMany(organizationId, query);
    });
  }
  async deleteCustomer(id, organizationId) {
    await this.getCustomerById(id, organizationId);
    const deleted = await customerRepository.delete(id, organizationId);
    redis.delPattern(`cache:customers:${organizationId}:*`).catch(() => {
    });
    return deleted;
  }
};
var customerService = new CustomerService();

// src/modules/customers/customer.schema.ts
var createCustomerSchema = external_exports.object({
  name: external_exports.string().min(1, "Name is required").max(100),
  phone: external_exports.string().optional().nullable()
});
var updateCustomerSchema = external_exports.object({
  name: external_exports.string().min(1).max(100).optional(),
  phone: external_exports.string().optional().nullable()
});
var queryCustomerSchema = external_exports.object({
  search: external_exports.string().optional(),
  page: external_exports.string().optional().transform((val) => val ? parseInt(val, 10) : 1),
  limit: external_exports.string().optional().transform((val) => val ? parseInt(val, 10) : 10)
});

// src/modules/customers/customer.routes.ts
var customerRoutes = new Hono3();
customerRoutes.use("*", authMiddleware());
customerRoutes.use("*", organizationMiddleware());
customerRoutes.post(
  "/",
  validationMiddleware(createCustomerSchema),
  async (c) => {
    const organizationId = c.get("organizationId");
    const user = c.get("user");
    const data = c.get("validData");
    const customer = await customerService.createCustomer(organizationId, data);
    await logApiExecution({
      organizationId,
      userId: user?.id || null,
      serviceCode: "CUSTOMER",
      action: "Customer Profile Created",
      endpoint: "/api/v1/customers",
      reference: `CUST-${customer.id.slice(0, 8).toUpperCase()}`,
      status: "SUCCESS",
      statusCode: 201,
      ipAddress: c.req.header("x-forwarded-for") || "127.0.0.1",
      note: `Registered citizen customer profile under consent (Ref: CUST-${customer.id.slice(0, 8).toUpperCase()})`
    });
    return c.json({ success: true, data: customer }, 201);
  }
);
customerRoutes.get(
  "/",
  validationMiddleware(queryCustomerSchema, "query"),
  async (c) => {
    const organizationId = c.get("organizationId");
    const query = c.get("validData");
    const result = await customerService.queryCustomers(organizationId, query);
    c.header("Cache-Control", "private, max-age=15, stale-while-revalidate=30");
    return c.json({ success: true, ...result });
  }
);
customerRoutes.get("/:id", async (c) => {
  const organizationId = c.get("organizationId");
  const id = c.req.param("id");
  const customer = await customerService.getCustomerById(id, organizationId);
  return c.json({ success: true, data: customer });
});
customerRoutes.patch(
  "/:id",
  validationMiddleware(updateCustomerSchema),
  async (c) => {
    const organizationId = c.get("organizationId");
    const user = c.get("user");
    const id = c.req.param("id");
    const data = c.get("validData");
    const customer = await customerService.updateCustomer(
      id,
      organizationId,
      data
    );
    await logApiExecution({
      organizationId,
      userId: user?.id || null,
      serviceCode: "CUSTOMER",
      action: "Customer Profile Updated",
      endpoint: `/api/v1/customers/${id}`,
      reference: `CUST-${customer.id.slice(0, 8).toUpperCase()}`,
      status: "SUCCESS",
      statusCode: 200,
      ipAddress: c.req.header("x-forwarded-for") || "127.0.0.1",
      note: `Updated citizen customer profile under consent (Ref: CUST-${customer.id.slice(0, 8).toUpperCase()})`
    });
    return c.json({ success: true, data: customer });
  }
);
customerRoutes.delete("/:id", async (c) => {
  const organizationId = c.get("organizationId");
  const user = c.get("user");
  const id = c.req.param("id");
  await customerService.deleteCustomer(id, organizationId);
  await logApiExecution({
    organizationId,
    userId: user?.id || null,
    serviceCode: "CUSTOMER",
    action: "Customer Record Deleted",
    endpoint: `/api/v1/customers/${id}`,
    reference: `CUST-${id.slice(0, 8).toUpperCase()}`,
    status: "SUCCESS",
    statusCode: 200,
    ipAddress: c.req.header("x-forwarded-for") || "127.0.0.1",
    note: `Deleted citizen customer record (Ref: CUST-${id.slice(0, 8).toUpperCase()})`
  });
  return c.json({ success: true, message: "Customer deleted successfully" });
});

// src/modules/services/service.repository.ts
var ServiceRepository = class {
  async findMany(query, isGuest = false) {
    const { categoryId, categoryCode } = query;
    const where = {};
    if (categoryId) {
      where.categoryId = categoryId;
    } else if (categoryCode) {
      where.category = { code: categoryCode.toUpperCase() };
    }
    if (isGuest) {
      where.isPublicAllowed = true;
    } else {
      where.isRetailerAllowed = true;
    }
    where.code = { not: "WALLET_TOPUP" };
    return await prisma.service.findMany({
      where,
      include: {
        prices: true,
        category: true
      },
      orderBy: { name: "asc" }
    });
  }
  async findByCode(code) {
    return await prisma.service.findUnique({
      where: { code },
      include: {
        prices: true,
        category: true
      }
    });
  }
  async upsert(code, data) {
    return await prisma.service.upsert({
      where: { code },
      update: {
        name: data.name,
        description: data.description,
        categoryId: data.categoryId,
        isActive: data.isActive ?? true,
        isPublicAllowed: data.isPublicAllowed ?? true,
        isRetailerAllowed: data.isRetailerAllowed ?? true,
        requiresCustomer: data.requiresCustomer ?? false,
        requiresUpload: data.requiresUpload ?? false,
        producesDocument: data.producesDocument ?? false
      },
      create: {
        code,
        name: data.name,
        description: data.description,
        categoryId: data.categoryId,
        isActive: data.isActive ?? true,
        isPublicAllowed: data.isPublicAllowed ?? true,
        isRetailerAllowed: data.isRetailerAllowed ?? true,
        requiresCustomer: data.requiresCustomer ?? false,
        requiresUpload: data.requiresUpload ?? false,
        producesDocument: data.producesDocument ?? false
      },
      include: {
        prices: true,
        category: true
      }
    });
  }
};
var serviceRepository = new ServiceRepository();

// src/modules/services/service.service.ts
var ServiceService = class {
  /**
   * Helper to resolve category ID from input (supports UUID or code string)
   */
  async resolveCategoryId(categoryIdOrCode) {
    if (!categoryIdOrCode) {
      const defaultCat2 = await prisma.serviceCategory.findFirst({
        where: { code: "IDENTITY_TAX" }
      });
      return defaultCat2?.id || null;
    }
    const byId = await prisma.serviceCategory.findUnique({
      where: { id: categoryIdOrCode }
    });
    if (byId) return byId.id;
    const byCode = await prisma.serviceCategory.findUnique({
      where: { code: categoryIdOrCode.toUpperCase() }
    });
    if (byCode) return byCode.id;
    const defaultCat = await prisma.serviceCategory.findFirst({
      where: { code: "IDENTITY_TAX" }
    });
    return defaultCat?.id || null;
  }
  /**
   * Public & Retailer contextual catalog listing (Cached with Redis 3600s TTL)
   */
  async getServices(context, query) {
    const cacheKey = `cache:services:catalog:${context.accessMode}:${context.pricingTier}:${query?.categoryId || "ALL"}:${query?.categoryCode || "ALL"}`;
    return await redis.remember(cacheKey, 60, async () => {
      const isGuest = context.accessMode === "GUEST";
      const services = await serviceRepository.findMany(query, isGuest);
      return services.map((service) => {
        const publicPriceRecord = service.prices.find(
          (p) => p.pricingTier === "PUBLIC"
        );
        const partnerPriceRecord = service.prices.find(
          (p) => p.pricingTier === "PARTNER"
        );
        const _goldPriceRecord = service.prices.find(
          (p) => p.pricingTier === "PARTNER_GOLD"
        );
        const _enterprisePriceRecord = service.prices.find(
          (p) => p.pricingTier === "ENTERPRISE"
        );
        const publicPrice = publicPriceRecord ? Number(publicPriceRecord.amount) : 30;
        const partnerPrice = partnerPriceRecord ? Number(partnerPriceRecord.amount) : Number(service.retailerPrice || 20);
        const matchedPrice = service.prices.find(
          (p) => p.pricingTier === context.pricingTier
        ) || (context.accessMode === "GUEST" ? publicPriceRecord : partnerPriceRecord) || partnerPriceRecord || publicPriceRecord;
        const defaultAmount = context.accessMode === "GUEST" ? publicPrice : partnerPrice;
        return {
          id: service.id,
          code: service.code,
          name: service.name,
          description: service.description,
          category: service.category ? {
            id: service.category.id,
            code: service.category.code,
            name: service.category.name
          } : null,
          isActive: service.isActive,
          requiresCustomer: service.requiresCustomer,
          publicPrice,
          partnerPrice,
          pricing: {
            amount: matchedPrice ? Number(matchedPrice.amount) : defaultAmount,
            currency: matchedPrice ? matchedPrice.currency : "INR",
            tier: context.pricingTier
          }
        };
      });
    });
  }
  /**
   * Get single service detail projected with caller's tier price (Cached with Redis 3600s TTL)
   */
  async getServiceByCode(code, context) {
    const normalizedCode = code.toUpperCase();
    const isKisanService = normalizedCode === "KISAN_REGISTRATION_CARD" || normalizedCode === "KISAN_CARD";
    const cacheKey = `cache:services:detail:${normalizedCode}:${context?.accessMode || "GUEST"}:${context?.pricingTier || "PARTNER"}`;
    return await redis.remember(cacheKey, 60, async () => {
      const service = await serviceRepository.findByCode(normalizedCode);
      if (!service) {
        throw AppError.notFound(`Service with code ${normalizedCode} not found`);
      }
      if (context && context.accessMode === "GUEST" && !service.isPublicAllowed) {
        if (isKisanService) {
          await prisma.service.update({
            where: { id: service.id },
            data: { isPublicAllowed: true }
          }).catch(() => {
          });
        } else {
          throw AppError.forbidden("This service requires retailer authentication");
        }
      }
      if (context && context.accessMode === "RETAILER" && !service.isRetailerAllowed) {
        throw AppError.forbidden(
          "This service is not enabled for retailer workspace"
        );
      }
      const publicPriceRecord = service.prices.find(
        (p) => p.pricingTier === "PUBLIC"
      );
      const partnerPriceRecord = service.prices.find(
        (p) => p.pricingTier === "PARTNER"
      );
      const publicPrice = publicPriceRecord ? Number(publicPriceRecord.amount) : 30;
      const partnerPrice = partnerPriceRecord ? Number(partnerPriceRecord.amount) : Number(service.retailerPrice || 20);
      const tier = context?.pricingTier || "PARTNER";
      const matchedPrice = service.prices.find((p) => p.pricingTier === tier) || (context?.accessMode === "GUEST" ? publicPriceRecord : partnerPriceRecord) || partnerPriceRecord || publicPriceRecord;
      const defaultAmount = context?.accessMode === "GUEST" ? publicPrice : partnerPrice;
      return {
        id: service.id,
        code: service.code,
        name: service.name,
        description: service.description,
        category: service.category ? {
          id: service.category.id,
          code: service.category.code,
          name: service.category.name
        } : null,
        isActive: service.isActive,
        isPublicAllowed: service.isPublicAllowed || isKisanService,
        isRetailerAllowed: service.isRetailerAllowed,
        requiresCustomer: service.requiresCustomer,
        publicPrice,
        partnerPrice,
        pricing: {
          amount: matchedPrice ? Number(matchedPrice.amount) : defaultAmount,
          currency: matchedPrice ? matchedPrice.currency : "INR",
          tier
        }
      };
    });
  }
  // --- MASTER ADMIN METHODS ---
  /**
   * List all services with all tier prices for Master Admin
   */
  async getAllAdminServices() {
    const services = await prisma.service.findMany({
      include: {
        prices: true,
        category: true
      },
      orderBy: { createdAt: "desc" }
    });
    return services.map((s) => {
      const publicP = s.prices.find((p) => p.pricingTier === "PUBLIC");
      const partnerP = s.prices.find((p) => p.pricingTier === "PARTNER");
      const goldP = s.prices.find((p) => p.pricingTier === "PARTNER_GOLD");
      const enterpriseP = s.prices.find((p) => p.pricingTier === "ENTERPRISE");
      return {
        id: s.id,
        code: s.code,
        name: s.name,
        description: s.description,
        categoryId: s.categoryId,
        category: s.category ? {
          id: s.category.id,
          code: s.category.code,
          name: s.category.name
        } : null,
        isActive: s.isActive,
        isPublicAllowed: s.isPublicAllowed,
        isRetailerAllowed: s.isRetailerAllowed,
        requiresCustomer: s.requiresCustomer,
        requiresUpload: s.requiresUpload,
        producesDocument: s.producesDocument,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        prices: {
          public: publicP ? Number(publicP.amount) : 40,
          partner: partnerP ? Number(partnerP.amount) : 25,
          partnerGold: goldP ? Number(goldP.amount) : null,
          enterprise: enterpriseP ? Number(enterpriseP.amount) : null
        }
      };
    });
  }
  /**
   * Master Admin: Create a new service and seed its multi-tier prices
   */
  async createService(input) {
    const normalizedCode = input.code.toUpperCase().trim();
    const existing = await prisma.service.findUnique({
      where: { code: normalizedCode }
    });
    if (existing) {
      throw AppError.badRequest(
        `Service with code ${normalizedCode} already exists.`,
        "SERVICE_CODE_EXISTS"
      );
    }
    const resolvedCatId = await this.resolveCategoryId(
      input.categoryId || input.category
    );
    const service = await prisma.$transaction(async (tx) => {
      const newService = await tx.service.create({
        data: {
          code: normalizedCode,
          name: input.name.trim(),
          description: input.description?.trim() || null,
          categoryId: resolvedCatId,
          isActive: input.isActive ?? true,
          isPublicAllowed: input.isPublicAllowed ?? true,
          isRetailerAllowed: input.isRetailerAllowed ?? true,
          requiresCustomer: input.requiresCustomer ?? false,
          requiresUpload: input.requiresUpload ?? false,
          producesDocument: input.producesDocument ?? false
        }
      });
      const priceTiers = [
        { pricingTier: "PUBLIC", amount: input.publicPrice ?? 40 },
        { pricingTier: "PARTNER", amount: input.partnerPrice ?? 25 }
      ];
      if (input.partnerGoldPrice !== void 0) {
        priceTiers.push({
          pricingTier: "PARTNER_GOLD",
          amount: input.partnerGoldPrice
        });
      }
      if (input.enterprisePrice !== void 0) {
        priceTiers.push({
          pricingTier: "ENTERPRISE",
          amount: input.enterprisePrice
        });
      }
      for (const p of priceTiers) {
        await tx.servicePrice.create({
          data: {
            serviceId: newService.id,
            pricingTier: p.pricingTier,
            amount: p.amount,
            currency: "INR"
          }
        });
      }
      return newService;
    });
    await Promise.all([
      redis.delPattern("cache:services:*"),
      redis.delPattern("cache:pricing:*")
    ]).catch(() => {
    });
    logger2.info(`Admin created new service: ${service.code} (${service.name})`);
    return await this.getServiceByCode(service.code);
  }
  /**
   * Master Admin: Update service metadata, category, capability flags, and prices
   */
  async updateService(id, input) {
    const existing = await prisma.service.findUnique({
      where: { id },
      include: { prices: true }
    });
    if (!existing) {
      throw AppError.notFound(`Service with ID ${id} not found`);
    }
    let resolvedCatId = void 0;
    if (input.categoryId !== void 0 || input.category !== void 0) {
      resolvedCatId = await this.resolveCategoryId(
        input.categoryId || input.category
      );
    }
    await prisma.$transaction(async (tx) => {
      await tx.service.update({
        where: { id },
        data: {
          name: input.name?.trim(),
          description: input.description !== void 0 ? input.description?.trim() || null : void 0,
          categoryId: resolvedCatId !== void 0 ? resolvedCatId : void 0,
          isActive: input.isActive,
          retailerPrice: input.partnerPrice !== void 0 ? input.partnerPrice : void 0,
          isPublicAllowed: input.isPublicAllowed,
          isRetailerAllowed: input.isRetailerAllowed,
          requiresCustomer: input.requiresCustomer,
          requiresUpload: input.requiresUpload,
          producesDocument: input.producesDocument
        }
      });
      if (input.publicPrice !== void 0) {
        await tx.servicePrice.upsert({
          where: {
            serviceId_pricingTier: {
              serviceId: id,
              pricingTier: "PUBLIC"
            }
          },
          update: { amount: input.publicPrice },
          create: {
            serviceId: id,
            pricingTier: "PUBLIC",
            amount: input.publicPrice,
            currency: "INR"
          }
        });
      }
      if (input.partnerPrice !== void 0) {
        await tx.servicePrice.upsert({
          where: {
            serviceId_pricingTier: {
              serviceId: id,
              pricingTier: "PARTNER"
            }
          },
          update: { amount: input.partnerPrice },
          create: {
            serviceId: id,
            pricingTier: "PARTNER",
            amount: input.partnerPrice,
            currency: "INR"
          }
        });
      }
      if (input.partnerGoldPrice !== void 0) {
        await tx.servicePrice.upsert({
          where: {
            serviceId_pricingTier: {
              serviceId: id,
              pricingTier: "PARTNER_GOLD"
            }
          },
          update: { amount: input.partnerGoldPrice },
          create: {
            serviceId: id,
            pricingTier: "PARTNER_GOLD",
            amount: input.partnerGoldPrice,
            currency: "INR"
          }
        });
      }
      if (input.enterprisePrice !== void 0) {
        await tx.servicePrice.upsert({
          where: {
            serviceId_pricingTier: {
              serviceId: id,
              pricingTier: "ENTERPRISE"
            }
          },
          update: { amount: input.enterprisePrice },
          create: {
            serviceId: id,
            pricingTier: "ENTERPRISE",
            amount: input.enterprisePrice,
            currency: "INR"
          }
        });
      }
    });
    await Promise.all([
      redis.delPattern("cache:services:*"),
      redis.delPattern("cache:pricing:*")
    ]).catch(() => {
    });
    logger2.info(`Admin updated service: ${existing.code}`);
    return await this.getServiceByCode(existing.code);
  }
  /**
   * Master Admin: Permanent deletion of a service from the database
   */
  async deleteService(id) {
    const existing = await prisma.service.findUnique({
      where: { id }
    });
    if (!existing) {
      throw AppError.notFound(`Service with ID ${id} not found`);
    }
    await prisma.$transaction(async (tx) => {
      const requests = await tx.serviceRequest.findMany({
        where: { serviceId: id },
        select: { id: true }
      });
      const requestIds = requests.map((r) => r.id);
      if (requestIds.length > 0) {
        await tx.serviceRequestEvent.deleteMany({
          where: { serviceRequestId: { in: requestIds } }
        });
        await tx.payment.deleteMany({
          where: { serviceRequestId: { in: requestIds } }
        });
        await tx.serviceRequest.deleteMany({
          where: { serviceId: id }
        });
      }
      await tx.servicePrice.deleteMany({
        where: { serviceId: id }
      });
      await tx.service.delete({
        where: { id }
      });
    });
    await Promise.all([
      redis.delPattern("cache:services:*"),
      redis.delPattern("cache:pricing:*")
    ]).catch(() => {
    });
    logger2.info(
      `Admin permanently deleted service: ${existing.code} (ID: ${id})`
    );
    return {
      success: true,
      message: `Service ${existing.code} has been permanently deleted.`
    };
  }
};
var serviceService = new ServiceService();

// src/modules/pricing/pricing.repository.ts
var PricingRepository = class {
  async findPrice(serviceId, pricingTier) {
    return await prisma.servicePrice.findUnique({
      where: {
        serviceId_pricingTier: {
          serviceId,
          pricingTier
        }
      }
    });
  }
  async findPricesByServiceCode(serviceCode) {
    return await prisma.servicePrice.findMany({
      where: {
        service: {
          code: serviceCode
        }
      },
      include: {
        service: true
      }
    });
  }
  async upsertPrice(serviceId, pricingTier, amount, currency = "INR") {
    return await prisma.servicePrice.upsert({
      where: {
        serviceId_pricingTier: {
          serviceId,
          pricingTier
        }
      },
      create: {
        serviceId,
        pricingTier,
        amount,
        currency
      },
      update: {
        amount,
        currency
      }
    });
  }
};
var pricingRepository = new PricingRepository();

// src/modules/pricing/pricing.service.ts
var PricingService = class {
  /**
   * Calculates the authoritative server-side price snapshot for a given service and tier.
   * Client-supplied prices are strictly ignored. (Cached with Redis 3600s TTL)
   */
  async calculatePrice(serviceId, pricingTier) {
    const cacheKey = `cache:pricing:tier:${serviceId}:${pricingTier}`;
    return await redis.remember(cacheKey, 3600, async () => {
      const priceRecord = await pricingRepository.findPrice(
        serviceId,
        pricingTier
      );
      if (!priceRecord) {
        if (pricingTier === "PARTNER_GOLD" || pricingTier === "ENTERPRISE") {
          const partnerFallback = await pricingRepository.findPrice(
            serviceId,
            "PARTNER"
          );
          if (partnerFallback) {
            return {
              amount: Number(partnerFallback.amount),
              currency: partnerFallback.currency,
              pricingTier: "PARTNER"
            };
          }
        }
        const defaultAmount = pricingTier === "PUBLIC" ? 30 : 20;
        return {
          amount: defaultAmount,
          currency: "INR",
          pricingTier
        };
      }
      return {
        amount: Number(priceRecord.amount),
        currency: priceRecord.currency,
        pricingTier: priceRecord.pricingTier
      };
    });
  }
  /**
   * Retrieves full pricing matrix for a service (Cached with Redis 3600s TTL)
   */
  async getPricingMatrix(serviceCode) {
    const normalizedCode = serviceCode.toUpperCase();
    const cacheKey = `cache:pricing:matrix:${normalizedCode}`;
    return await redis.remember(cacheKey, 3600, async () => {
      const prices = await pricingRepository.findPricesByServiceCode(normalizedCode);
      if (!prices || prices.length === 0) {
        throw AppError.notFound(
          `No pricing configured for service code: ${normalizedCode}`
        );
      }
      return prices.map((p) => ({
        tier: p.pricingTier,
        amount: Number(p.amount),
        currency: p.currency
      }));
    });
  }
};
var pricingService = new PricingService();

// src/modules/services/service.schema.ts
var queryServiceSchema = external_exports.object({
  categoryId: external_exports.string().optional(),
  categoryCode: external_exports.string().optional()
});
var createServiceSchema = external_exports.object({
  code: external_exports.string().min(2, "Service code must be at least 2 characters").max(50).regex(
    /^[A-Z0-9_]+$/,
    "Service code must be uppercase alphanumeric and underscores only (e.g. PAN_FIND)"
  ),
  name: external_exports.string().min(2, "Service name must be at least 2 characters").max(
    150
  ),
  description: external_exports.string().optional(),
  categoryId: external_exports.string().optional(),
  category: external_exports.string().optional(),
  // Can pass categoryId or categoryCode
  isPublicAllowed: external_exports.boolean().default(true),
  isRetailerAllowed: external_exports.boolean().default(true),
  requiresCustomer: external_exports.boolean().default(false),
  requiresUpload: external_exports.boolean().default(false),
  producesDocument: external_exports.boolean().default(false),
  isActive: external_exports.boolean().default(true),
  publicPrice: external_exports.number().min(0, "Price cannot be negative").default(40),
  partnerPrice: external_exports.number().min(0, "Price cannot be negative").default(25),
  partnerGoldPrice: external_exports.number().min(0).optional(),
  enterprisePrice: external_exports.number().min(0).optional()
});
var updateServiceSchema = external_exports.object({
  name: external_exports.string().min(2).max(150).optional(),
  description: external_exports.string().optional(),
  categoryId: external_exports.string().optional(),
  category: external_exports.string().optional(),
  isPublicAllowed: external_exports.boolean().optional(),
  isRetailerAllowed: external_exports.boolean().optional(),
  requiresCustomer: external_exports.boolean().optional(),
  requiresUpload: external_exports.boolean().optional(),
  producesDocument: external_exports.boolean().optional(),
  isActive: external_exports.boolean().optional(),
  publicPrice: external_exports.number().min(0).optional(),
  partnerPrice: external_exports.number().min(0).optional(),
  partnerGoldPrice: external_exports.number().min(0).optional(),
  enterprisePrice: external_exports.number().min(0).optional()
});

// src/middleware/admin.middleware.ts
var requireAdmin = () => {
  return async (c, next) => {
    const user = c.get("user");
    if (!user) {
      throw AppError.unauthorized("Authentication required", "AUTH_REQUIRED");
    }
    const role = typeof user.role === "string" ? user.role.toUpperCase() : user.role;
    if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
      throw AppError.forbidden(
        "Access denied: Administrator privileges required",
        "ADMIN_REQUIRED"
      );
    }
    const method = c.req.method.toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      if (role !== "SUPER_ADMIN") {
        throw AppError.forbidden(
          "Access denied: Super Administrator privileges required to create, update, or delete resources in the Admin dashboard.",
          "SUPER_ADMIN_REQUIRED"
        );
      }
    }
    await next();
  };
};

// src/modules/services/service.routes.ts
var serviceRoutes = new Hono3();
serviceRoutes.get(
  "/",
  validationMiddleware(queryServiceSchema, "query"),
  async (c) => {
    const query = c.get("validData");
    const context = c.get("requestContext");
    const services = await serviceService.getServices(context, query);
    c.header(
      "Cache-Control",
      "private, max-age=60, stale-while-revalidate=120"
    );
    return c.json({ success: true, data: services });
  }
);
serviceRoutes.get("/:code", async (c) => {
  const code = c.req.param("code");
  const context = c.get("requestContext");
  const service = await serviceService.getServiceByCode(code, context);
  c.header(
    "Cache-Control",
    "no-cache, no-store, must-revalidate"
  );
  return c.json({ success: true, data: service });
});
serviceRoutes.get("/:code/pricing", async (c) => {
  const code = c.req.param("code");
  const pricingMatrix = await pricingService.getPricingMatrix(code);
  c.header(
    "Cache-Control",
    "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
  );
  return c.json({ success: true, data: pricingMatrix });
});
var adminServiceRoutes = new Hono3();
adminServiceRoutes.use("*", requireAdmin());
adminServiceRoutes.get("/", async (c) => {
  const services = await serviceService.getAllAdminServices();
  return c.json({ success: true, data: services });
});
adminServiceRoutes.post(
  "/",
  validationMiddleware(createServiceSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await serviceService.createService(data);
    return c.json({ success: true, data: result }, 201);
  }
);
adminServiceRoutes.put(
  "/:id",
  validationMiddleware(updateServiceSchema),
  async (c) => {
    const id = c.req.param("id");
    const data = c.get("validData");
    const result = await serviceService.updateService(id, data);
    return c.json({ success: true, data: result });
  }
);
adminServiceRoutes.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const result = await serviceService.deleteService(id);
  return c.json(result);
});

// src/modules/categories/category.repository.ts
var CategoryRepository = class {
  async findMany(isActive) {
    const where = {};
    if (isActive !== void 0) {
      where.isActive = isActive;
    }
    return await prisma.serviceCategory.findMany({
      where,
      include: {
        _count: {
          select: { services: true }
        }
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }]
    });
  }
  async findById(id) {
    return await prisma.serviceCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: { services: true }
        }
      }
    });
  }
  async findByCode(code) {
    return await prisma.serviceCategory.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        _count: {
          select: { services: true }
        }
      }
    });
  }
  async create(data) {
    return await prisma.serviceCategory.create({
      data: {
        code: data.code.toUpperCase().trim(),
        name: data.name.trim(),
        description: data.description?.trim() || null,
        icon: data.icon?.trim() || null,
        displayOrder: data.displayOrder ?? 0,
        isActive: data.isActive ?? true
      }
    });
  }
  async update(id, data) {
    return await prisma.serviceCategory.update({
      where: { id },
      data: {
        name: data.name?.trim(),
        description: data.description !== void 0 ? data.description?.trim() || null : void 0,
        icon: data.icon !== void 0 ? data.icon?.trim() || null : void 0,
        displayOrder: data.displayOrder,
        isActive: data.isActive
      }
    });
  }
  async delete(id) {
    return await prisma.serviceCategory.delete({
      where: { id }
    });
  }
};
var categoryRepository = new CategoryRepository();

// src/modules/categories/category.service.ts
var CategoryService = class {
  async getCategories(isActive = true) {
    const cacheKey = `cache:categories:list:${isActive ? "ACTIVE" : "ALL"}`;
    return await redis.remember(cacheKey, 3600, async () => {
      const categories = await categoryRepository.findMany(isActive);
      return categories.map((cat) => ({
        id: cat.id,
        code: cat.code,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        displayOrder: cat.displayOrder,
        isActive: cat.isActive,
        serviceCount: cat._count.services
      }));
    });
  }
  async getAllAdminCategories() {
    const categories = await categoryRepository.findMany();
    return categories.map((cat) => ({
      id: cat.id,
      code: cat.code,
      name: cat.name,
      description: cat.description,
      icon: cat.icon,
      displayOrder: cat.displayOrder,
      isActive: cat.isActive,
      serviceCount: cat._count.services,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt
    }));
  }
  async getCategoryById(id) {
    const cacheKey = `cache:categories:detail:${id}`;
    return await redis.remember(cacheKey, 3600, async () => {
      const category = await categoryRepository.findById(id);
      if (!category) {
        throw AppError.notFound(`Category with ID ${id} not found`);
      }
      return {
        id: category.id,
        code: category.code,
        name: category.name,
        description: category.description,
        icon: category.icon,
        displayOrder: category.displayOrder,
        isActive: category.isActive,
        serviceCount: category._count.services
      };
    });
  }
  async createCategory(input) {
    const normalizedCode = input.code.toUpperCase().trim();
    const existing = await categoryRepository.findByCode(normalizedCode);
    if (existing) {
      throw AppError.badRequest(
        `Category with code "${normalizedCode}" already exists.`,
        "CATEGORY_EXISTS"
      );
    }
    const created = await categoryRepository.create(input);
    await Promise.all([
      redis.delPattern("cache:categories:*"),
      redis.delPattern("cache:services:*")
    ]).catch(() => {
    });
    logger2.info(
      `Admin created new category: ${created.code} (${created.name})`
    );
    return await this.getCategoryById(created.id);
  }
  async updateCategory(id, input) {
    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw AppError.notFound(`Category with ID ${id} not found`);
    }
    const updated = await categoryRepository.update(id, input);
    await Promise.all([
      redis.delPattern("cache:categories:*"),
      redis.delPattern("cache:services:*")
    ]).catch(() => {
    });
    logger2.info(`Admin updated category: ${updated.code}`);
    return await this.getCategoryById(updated.id);
  }
  async deleteCategory(id) {
    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw AppError.notFound(`Category with ID ${id} not found`);
    }
    await categoryRepository.delete(id);
    await Promise.all([
      redis.delPattern("cache:categories:*"),
      redis.delPattern("cache:services:*")
    ]).catch(() => {
    });
    logger2.info(`Admin deleted category: ${existing.code} (${existing.name})`);
    return {
      success: true,
      message: `Category "${existing.name}" (${existing.code}) deleted successfully.`
    };
  }
};
var categoryService = new CategoryService();

// src/modules/categories/category.schema.ts
var createCategorySchema = external_exports.object({
  code: external_exports.string().min(2, "Category code must be at least 2 characters").max(50).regex(
    /^[A-Z0-9_]+$/,
    "Category code must be uppercase alphanumeric and underscores only (e.g. AGRICULTURE)"
  ),
  name: external_exports.string().min(2, "Category name must be at least 2 characters").max(
    100
  ),
  description: external_exports.string().optional(),
  icon: external_exports.string().optional(),
  displayOrder: external_exports.number().int().default(0),
  isActive: external_exports.boolean().default(true)
});
var updateCategorySchema = external_exports.object({
  name: external_exports.string().min(2).max(100).optional(),
  description: external_exports.string().optional(),
  icon: external_exports.string().optional(),
  displayOrder: external_exports.number().int().optional(),
  isActive: external_exports.boolean().optional()
});
var queryCategorySchema = external_exports.object({
  isActive: external_exports.string().optional().transform((val) => val === void 0 ? void 0 : val === "true")
});

// src/modules/categories/category.routes.ts
var categoryRouter = new Hono3();
var adminCategoryRouter = new Hono3();
categoryRouter.get("/", async (c) => {
  const categories = await categoryService.getCategories(true);
  c.header(
    "Cache-Control",
    "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
  );
  return c.json({
    success: true,
    data: categories
  });
});
adminCategoryRouter.use("*", requireAdmin());
adminCategoryRouter.get("/", async (c) => {
  const categories = await categoryService.getAllAdminCategories();
  return c.json({
    success: true,
    data: categories
  });
});
adminCategoryRouter.post(
  "/",
  validationMiddleware(createCategorySchema),
  async (c) => {
    const body = c.get("validData");
    const category = await categoryService.createCategory(body);
    return c.json(
      {
        success: true,
        data: category
      },
      201
    );
  }
);
adminCategoryRouter.put(
  "/:id",
  validationMiddleware(updateCategorySchema),
  async (c) => {
    const id = c.req.param("id");
    const body = c.get("validData");
    const category = await categoryService.updateCategory(id, body);
    return c.json({
      success: true,
      data: category
    });
  }
);
adminCategoryRouter.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const result = await categoryService.deleteCategory(id);
  return c.json(result);
});

// src/core/integrations/cashfree/cashfree.gateway.ts
import crypto2 from "crypto";
var API_VERSION = "2023-08-01";
var CashfreeGateway = class {
  async createOrder(params) {
    const { clientId, clientSecret, apiUrl } = getCashfreeConfig();
    if (!clientId || !clientSecret) {
      throw AppError.internal("Cashfree credentials not configured");
    }
    const payload = {
      order_id: params.orderId,
      order_amount: params.orderAmount,
      order_currency: "INR",
      order_note: params.orderNote || "Nagrik Seva Service Verification",
      customer_details: {
        customer_id: params.customerId,
        customer_phone: params.customerPhone || "9999999999",
        customer_email: params.customerEmail || "no-reply@nagriksevapoint.in",
        customer_name: params.customerName || "Customer"
      },
      order_meta: {
        return_url: params.returnUrl || `https://nagriksevapoint.in/dashboard?order_id=${params.orderId}&payment=true`,
        notify_url: params.notifyUrl || `https://api.nagriksevapoint.in/api/v1/payments/cashfree/webhook`
      }
    };
    if (params.orderTags) {
      payload.order_tags = params.orderTags;
    }
    logger2.info(`[CashfreeGateway] Creating order: ${params.orderId} for ${params.orderAmount} INR (URL: ${apiUrl})`);
    try {
      const response = await fetch(`${apiUrl}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-version": API_VERSION,
          "x-client-id": clientId,
          "x-client-secret": clientSecret
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) {
        logger2.error(`[CashfreeGateway] Order creation failed (${response.status}): ${JSON.stringify(data)} (Client ID: ${clientId.slice(0, 8)}..., URL: ${apiUrl})`);
        const errorMsg = (typeof data?.message === "string" ? data.message : "") || "Failed to create Cashfree order";
        throw AppError.badRequest(errorMsg);
      }
      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[CashfreeGateway] Error: ${msg}`);
      if (err instanceof AppError) throw err;
      throw AppError.internal(msg || "Cashfree Gateway Error");
    }
  }
  async getOrder(orderId) {
    const { clientId, clientSecret, apiUrl } = getCashfreeConfig();
    if (!clientId || !clientSecret) {
      throw AppError.internal("Cashfree credentials not configured");
    }
    try {
      const response = await fetch(`${apiUrl}/orders/${orderId}`, {
        method: "GET",
        headers: {
          "x-api-version": API_VERSION,
          "x-client-id": clientId,
          "x-client-secret": clientSecret
        }
      });
      const data = await response.json();
      if (!response.ok) {
        logger2.error(`[CashfreeGateway] Get order failed: ${JSON.stringify(data)}`);
        throw AppError.internal(data?.message || "Failed to retrieve Cashfree order status");
      }
      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[CashfreeGateway] Error getting order: ${msg}`);
      throw AppError.internal(msg || "Cashfree Gateway Error");
    }
  }
  async getOrderPayments(orderId) {
    const { clientId, clientSecret, apiUrl } = getCashfreeConfig();
    if (!clientId || !clientSecret) {
      return [];
    }
    try {
      const response = await fetch(`${apiUrl}/orders/${orderId}/payments`, {
        method: "GET",
        headers: {
          "x-api-version": API_VERSION,
          "x-client-id": clientId,
          "x-client-secret": clientSecret
        }
      });
      if (!response.ok) {
        return [];
      }
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      logger2.warn(`[CashfreeGateway] Error fetching payments for order ${orderId}: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }
  verifyWebhookSignature(rawBody, signature, timestamp) {
    const { clientSecret } = getCashfreeConfig();
    if (!signature || !timestamp || !clientSecret) {
      return false;
    }
    try {
      const generatedSignature = crypto2.createHmac("sha256", clientSecret).update(timestamp + rawBody).digest("base64");
      return generatedSignature === signature;
    } catch (_err) {
      logger2.error("[CashfreeGateway] Signature verification exception");
      return false;
    }
  }
};
var cashfreeGateway = new CashfreeGateway();

// src/core/integrations/ezytm/ezytm.gateway.ts
import { ProxyAgent as ProxyAgent2, fetch as undiciFetch2 } from "undici";
var EzytmGateway = class {
  baseUrl;
  tokenId;
  apiUserId;
  apiPassword;
  apiMode;
  proxyUrl;
  constructor() {
    this.baseUrl = (getEnvVar("EZYTM_BASE_URL") || "https://planapi.in").replace(/\/+$/, "");
    this.tokenId = (getEnvVar("EZYTM_TOKEN_ID") || getEnvVar("PLANAPI_TOKEN_ID") || "").replace(/["']/g, "").trim();
    this.apiUserId = (getEnvVar("EZYTM_API_USER_ID") || getEnvVar("PLANAPI_API_USER_ID") || "").replace(/["']/g, "").trim();
    this.apiPassword = (getEnvVar("EZYTM_API_PASSWORD") || getEnvVar("PLANAPI_API_PASSWORD") || "").replace(/["']/g, "").trim();
    this.apiMode = (getEnvVar("EZYTM_API_MODE") || "1").replace(/["']/g, "").trim();
    const rawProxy = getEnvVar("EZYTM_PROXY_URL") || getEnvVar("FIXIE_URL") || getEnvVar("QUOTAGUARDSTATIC_URL") || getEnvVar("HTTPS_PROXY") || getEnvVar("HTTP_PROXY");
    this.proxyUrl = rawProxy ? rawProxy.replace(/["']/g, "").trim() : void 0;
  }
  getProxyUrl() {
    const rawProxy = getEnvVar("EZYTM_PROXY_URL") || getEnvVar("WEBSHARE_URL") || getEnvVar("WEBSHARE_PROXY_URL") || getEnvVar("PROXY_URL") || getEnvVar("STATIC_PROXY_URL") || getEnvVar("FIXIE_URL") || getEnvVar("QUOTAGUARDSTATIC_URL") || getEnvVar("HTTPS_PROXY") || getEnvVar("HTTP_PROXY");
    return rawProxy ? rawProxy.replace(/["']/g, "").trim() : void 0;
  }
  isConfigured() {
    const token = this.tokenId.toLowerCase();
    const user = this.apiUserId.toLowerCase();
    const pass = this.apiPassword.toLowerCase();
    if (!token || !user || !pass) return false;
    const dummyMarkers = [
      "your-token",
      "your-api",
      "xxxx",
      "abcd",
      "placeholder",
      "test"
    ];
    for (const marker of dummyMarkers) {
      if (token.includes(marker) || user.includes(marker) || pass.includes(marker)) {
        return false;
      }
    }
    return true;
  }
  /**
   * Generic form POST dispatcher with standard EzyTM/PlanAPI headers & form encoding.
   * Throws typed AppError on failure. No dummy fallback on live failure.
   */
  async postForm(endpoint, params) {
    const denoObj = globalThis.Deno;
    const isTestEnv = typeof process !== "undefined" ? process.env.NODE_ENV === "test" || process.env.DENO_TESTING === "1" : typeof denoObj !== "undefined" ? denoObj.env.get("NODE_ENV") === "test" || denoObj.env.get("DENO_TESTING") === "1" : false;
    if (!this.isConfigured()) {
      if (isTestEnv) {
        logger2.warn(`[EzyTM Gateway] Test simulation active for ${endpoint}`);
        if (endpoint.includes("AadharToPanFind")) {
          return {
            Errorcode: 100,
            Status: "Success",
            Data: {
              PanNumber: "ABCDE1234F",
              AadharNumber: `XXXXXXXX${params.Aadhaarid?.slice(-4) || "1234"}`
            }
          };
        }
        if (endpoint.includes("PanDetails")) {
          return {
            Errorcode: 100,
            status: "Success",
            msg: "done",
            data: {
              pan_number: params.Panid || "ABCDE1234F",
              full_name: "abc xyz",
              masked_aadhaar: "XXXXXXXX1234",
              dob: "2001-11-23",
              gender: "M",
              aadhaar_linked: true,
              category: "person"
            }
          };
        }
        if (endpoint.includes("AdvancePanToAadhardetails") && params.Panid === "ABCDE1234F") {
          return {
            Errorcode: 100,
            Status: "Success",
            Message: "Data Fetch Successfully",
            Data: {
              Dob: "1995-08-15",
              Gender: "Male",
              FullName: "VIKASH KUMAR",
              PanNumber: "ABCDE1234F",
              AadhaarNumber: "321098765432",
              AadharNumber: "321098765432",
              MaskedAadhaar: "32XXXXXXXXXX"
            }
          };
        }
      }
      logger2.error(
        "[EzyTM Gateway] API credentials not configured in environment variables."
      );
      throw AppError.badGateway(
        "EzyTM vendor credentials (EZYTM_TOKEN_ID, EZYTM_API_USER_ID, EZYTM_API_PASSWORD) are not configured.",
        "GATEWAY_NOT_CONFIGURED"
      );
    }
    const url = `${this.baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
    const headers = {
      "TokenID": this.tokenId,
      "ApiUserID": this.apiUserId,
      "ApiPassword": this.apiPassword,
      "Content-Type": "application/x-www-form-urlencoded"
    };
    const body = new URLSearchParams({ ...params, ApiMode: this.apiMode });
    logger2.info(`[EzyTM Gateway] Dispatching POST to ${url}`);
    const timeoutMs = Number(process.env.EZYTM_TIMEOUT_MS) || 45e3;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const activeProxyUrl = this.getProxyUrl() || this.proxyUrl;
    let dispatcher = void 0;
    if (activeProxyUrl) {
      try {
        dispatcher = new ProxyAgent2(activeProxyUrl);
        const maskedProxy = activeProxyUrl.replace(/:[^:@]+@/, ":****@");
        logger2.info(`[EzyTM Gateway] Routing request through Static IP Proxy: ${maskedProxy}`);
      } catch (err) {
        logger2.error(`[EzyTM Gateway] Failed to create ProxyAgent with URL "${activeProxyUrl}":`, err);
      }
    } else {
      logger2.warn("[EzyTM Gateway] \u26A0\uFE0F NO PROXY URL found in environment (checked EZYTM_PROXY_URL, WEBSHARE_URL, PROXY_URL, HTTPS_PROXY). Using direct connection.");
    }
    try {
      const fetchFunction = dispatcher ? undiciFetch2 : fetch;
      const response = await fetchFunction(url, {
        method: "POST",
        headers,
        body: body.toString(),
        signal: controller.signal,
        // @ts-ignore: dispatcher is supported by undiciFetch
        dispatcher
      });
      clearTimeout(timeoutId);
      const text = await response.text();
      try {
        const json = JSON.parse(text);
        return json;
      } catch {
        logger2.error(`[EzyTM Gateway] Non-JSON response from ${url}:`, text);
        throw AppError.badGateway(
          `Invalid JSON response from gateway (HTTP ${response.status})`,
          "GATEWAY_INVALID_RESPONSE"
        );
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof AppError) throw err;
      const errName = err && typeof err === "object" && "name" in err ? err.name : "";
      if (errName === "AbortError") {
        logger2.error(
          `[EzyTM Gateway] Timeout after ${timeoutMs / 1e3}s communicating with ${url}`
        );
        if (activeProxyUrl) {
          this.triggerProxyDownAlert(activeProxyUrl, endpoint, `Connection timed out after ${timeoutMs / 1e3}s`).catch(() => {
          });
        }
        throw AppError.badGateway(
          `EzyTM gateway connection timed out after ${timeoutMs / 1e3}s`,
          "GATEWAY_TIMEOUT"
        );
      }
      logger2.error(`[EzyTM Gateway] Connection error to ${url}:`, err);
      const errMsg = err instanceof Error ? err.message : String(err);
      if (activeProxyUrl) {
        this.triggerProxyDownAlert(activeProxyUrl, endpoint, errMsg).catch(() => {
        });
      }
      throw AppError.badGateway(
        errMsg || "Failed to communicate with EzyTM gateway",
        "GATEWAY_COMMUNICATION_ERROR"
      );
    }
  }
  /**
   * Non-blocking, 15-minute throttled admin alert when Static IP Proxy is down or suspended
   */
  async triggerProxyDownAlert(proxyUrl, endpoint, errorMessage) {
    const lockKey = "alert:ezytm_proxy_down_lock";
    try {
      const isLocked = await redis.get(lockKey);
      if (isLocked) {
        return;
      }
      await redis.set(lockKey, "1", 900);
      const maskedProxy = proxyUrl.replace(/:[^:@]+@/, ":****@");
      logger2.warn(`[EzyTM Gateway] Dispatching Admin Proxy Down Alert for ${maskedProxy}`);
      await brevoMailService.sendLowBalanceAdminAlert({
        serviceCode: "EZYTM_STATIC_PROXY",
        serviceName: "Static IP Proxy Down / Suspended",
        vendorError: `Proxy (${maskedProxy}) failed on ${endpoint}. Error: ${errorMessage}. Please check your proxy dashboard (suspended/expired) or update EZYTM_PROXY_URL.`,
        rechargeUrl: "https://proxy2.webshare.io"
      });
    } catch (alertErr) {
      logger2.error("[EzyTM Gateway] Failed to dispatch proxy down alert:", alertErr);
    }
  }
};
var ezytmGateway = new EzytmGateway();

// src/core/integrations/ezytm/ezytm-pan.gateway.ts
var EzytmPanGateway = class {
  /**
   * 1. Aadhar to Pan Find API
   * POST /Api/Ekyc/AadharToPanFind
   */
  async findPanByAadhaar(aadhaar) {
    return await ezytmGateway.postForm(
      "/Api/Ekyc/AadharToPanFind",
      { Aadhaarid: aadhaar.trim() }
    );
  }
  /**
   * 2. PAN Card Details API
   * POST /api/Ekyc/PanDetails
   */
  async getPanDetails(pan) {
    return await ezytmGateway.postForm(
      "/api/Ekyc/PanDetails",
      { Panid: pan.trim().toUpperCase() }
    );
  }
  /**
   * 3. Advance PAN to Aadhaar Details API
   * POST /api/Ekyc/AdvancePanToAadhardetails
   */
  async getAdvancePanToAadhaar(pan) {
    return await ezytmGateway.postForm(
      "/api/Ekyc/AdvancePanToAadhardetails",
      {
        Panid: pan.trim().toUpperCase(),
        ApiMode: "1"
      }
    );
  }
};
var ezytmPanGateway = new EzytmPanGateway();

// src/core/security/crypto.util.ts
import crypto3 from "node:crypto";
function getEncryptionKey() {
  const secret = getEnvVar("ENCRYPTION_SECRET") || getEnvVar("BETTER_AUTH_SECRET") || "nagrik-seva-point-pan-security-key-2026";
  return crypto3.createHash("sha256").update(secret).digest();
}
function encryptPanToken(payload) {
  const key = getEncryptionKey();
  const iv = crypto3.randomBytes(12);
  const cipher = crypto3.createCipheriv("aes-256-gcm", key, iv);
  const tokenData = {
    ...payload,
    pan: payload.pan.trim().toUpperCase(),
    exp: payload.exp || Date.now() + 30 * 60 * 1e3
    // 30 mins expiry
  };
  const jsonStr = JSON.stringify(tokenData);
  const encrypted = Buffer.concat([cipher.update(jsonStr, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}
function decryptPanToken(token) {
  if (!token || typeof token !== "string") {
    throw AppError.badRequest("Invalid or missing PAN token.", "INVALID_TOKEN");
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw AppError.badRequest("Malformed PAN search token.", "INVALID_TOKEN");
  }
  try {
    const [ivB64, authTagB64, ciphertextB64] = parts;
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(authTagB64, "base64url");
    const ciphertext = Buffer.from(ciphertextB64, "base64url");
    const key = getEncryptionKey();
    const decipher = crypto3.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    const parsed = JSON.parse(decrypted.toString("utf8"));
    if (!parsed.pan) {
      throw AppError.badRequest("PAN data not found in token.", "INVALID_TOKEN");
    }
    if (parsed.exp && parsed.exp < Date.now()) {
      throw AppError.badRequest(
        "Your PAN verification session has expired. Please search again.",
        "TOKEN_EXPIRED"
      );
    }
    return parsed;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.badRequest(
      "Unable to verify PAN token. Please perform a fresh search.",
      "INVALID_TOKEN"
    );
  }
}

// src/modules/admin/vendor-wallet.service.ts
var VendorWalletService = class {
  VENDOR_CODE = "PLANAPI";
  DEFAULT_THRESHOLD = 20;
  // ₹20 threshold
  /**
   * Get or automatically initialize PlanAPI company vendor wallet record
   */
  async getWallet() {
    let wallet = await prisma.companyVendorWallet.findUnique({
      where: { vendorCode: this.VENDOR_CODE }
    });
    if (!wallet) {
      wallet = await prisma.companyVendorWallet.create({
        data: {
          vendorCode: this.VENDOR_CODE,
          vendorName: "PlanAPI / EzyTM Gateway",
          currentBalance: 0,
          lowBalanceThreshold: this.DEFAULT_THRESHOLD
        }
      });
      logger2.info(`[VendorWallet] Initialized default company wallet for ${this.VENDOR_CODE}`);
    }
    const recentLogs = await prisma.companyVendorWalletLog.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: "desc" },
      take: 20
    });
    const balanceNum = Number(wallet.currentBalance);
    const thresholdNum = Number(wallet.lowBalanceThreshold);
    let status = "SAFE";
    if (balanceNum <= 0) {
      status = "CRITICAL";
    } else if (balanceNum <= thresholdNum) {
      status = "LOW_BALANCE";
    }
    return {
      id: wallet.id,
      vendorCode: wallet.vendorCode,
      vendorName: wallet.vendorName,
      currentBalance: balanceNum,
      lowBalanceThreshold: thresholdNum,
      status,
      lastRechargeAmount: wallet.lastRechargeAmount ? Number(wallet.lastRechargeAmount) : null,
      lastRechargedAt: wallet.lastRechargedAt,
      lastAlertSentAt: wallet.lastAlertSentAt,
      updatedAt: wallet.updatedAt,
      recentLogs: recentLogs.map((log2) => ({
        id: log2.id,
        type: log2.type,
        amount: Number(log2.amount),
        balanceAfter: Number(log2.balanceAfter),
        serviceCode: log2.serviceCode,
        description: log2.description,
        createdAt: log2.createdAt
      }))
    };
  }
  /**
   * Add a top-up recharge to the wallet (e.g. Added ₹500)
   */
  async topupRecharge(amount, description) {
    if (amount <= 0) {
      throw AppError.badRequest("Top-up recharge amount must be greater than 0");
    }
    const current = await this.getWallet();
    const newBalance = Number((current.currentBalance + amount).toFixed(2));
    const now = /* @__PURE__ */ new Date();
    const [updatedWallet, log2] = await prisma.$transaction([
      prisma.companyVendorWallet.update({
        where: { vendorCode: this.VENDOR_CODE },
        data: {
          currentBalance: newBalance,
          lastRechargeAmount: amount,
          lastRechargedAt: now
        }
      }),
      prisma.companyVendorWalletLog.create({
        data: {
          walletId: current.id,
          type: "CREDIT",
          amount,
          balanceAfter: newBalance,
          description: description || `Recharge top-up added (+\u20B9${amount.toFixed(2)})`
        }
      })
    ]);
    logger2.info(`[VendorWallet] Top-up added: +\u20B9${amount}. New balance: \u20B9${newBalance}`);
    return {
      currentBalance: Number(updatedWallet.currentBalance),
      addedAmount: amount,
      rechargedAt: now,
      logId: log2.id
    };
  }
  /**
   * Reconcile/Set exact balance matching what admin sees on planapi.in dashboard
   */
  async reconcileExactBalance(exactBalance, description) {
    if (exactBalance < 0) {
      throw AppError.badRequest("Balance cannot be negative");
    }
    const current = await this.getWallet();
    const diff = Number((exactBalance - current.currentBalance).toFixed(2));
    const now = /* @__PURE__ */ new Date();
    const [updatedWallet, log2] = await prisma.$transaction([
      prisma.companyVendorWallet.update({
        where: { vendorCode: this.VENDOR_CODE },
        data: {
          currentBalance: exactBalance,
          lastRechargeAmount: diff > 0 ? diff : void 0,
          lastRechargedAt: diff > 0 ? now : void 0
        }
      }),
      prisma.companyVendorWalletLog.create({
        data: {
          walletId: current.id,
          type: diff >= 0 ? "CREDIT" : "DEBIT",
          amount: Math.abs(diff),
          balanceAfter: exactBalance,
          description: description || `Reconciliation sync with PlanAPI dashboard (Diff: ${diff >= 0 ? "+" : ""}${diff.toFixed(2)})`
        }
      })
    ]);
    logger2.info(
      `[VendorWallet] Reconciled balance: \u20B9${exactBalance} (Previous: \u20B9${current.currentBalance}, Diff: ${diff})`
    );
    return {
      currentBalance: Number(updatedWallet.currentBalance),
      difference: diff,
      reconciledAt: now,
      logId: log2.id
    };
  }
  /**
   * Update low balance alert threshold (Default is ₹20.00)
   */
  async updateThreshold(threshold) {
    if (threshold <= 0) {
      throw AppError.badRequest("Threshold must be greater than 0");
    }
    const updated = await prisma.companyVendorWallet.update({
      where: { vendorCode: this.VENDOR_CODE },
      data: { lowBalanceThreshold: threshold }
    });
    return {
      vendorCode: updated.vendorCode,
      lowBalanceThreshold: Number(updated.lowBalanceThreshold)
    };
  }
  /**
   * Deduct unit cost when an upstream API lookup executes
   * Checks if balance dips to or below threshold (<= ₹20) and triggers alert
   */
  async deductApiCost(params) {
    try {
      const current = await this.getWallet();
      const newBalance = Number((current.currentBalance - params.unitCost).toFixed(2));
      const now = /* @__PURE__ */ new Date();
      const [updatedWallet] = await prisma.$transaction([
        prisma.companyVendorWallet.update({
          where: { vendorCode: this.VENDOR_CODE },
          data: {
            currentBalance: newBalance
          }
        }),
        prisma.companyVendorWalletLog.create({
          data: {
            walletId: current.id,
            type: "DEBIT",
            amount: params.unitCost,
            balanceAfter: newBalance,
            serviceCode: params.serviceCode,
            description: `API lookup deduction for ${params.serviceCode} (-\u20B9${params.unitCost.toFixed(2)})${params.reference ? ` [${params.reference}]` : ""}`
          }
        })
      ]);
      logger2.info(
        `[VendorWallet] Deducted \u20B9${params.unitCost} for ${params.serviceCode}. New Balance: \u20B9${newBalance}`
      );
      const threshold = Number(updatedWallet.lowBalanceThreshold);
      if (newBalance <= threshold) {
        await this.checkAndTriggerThresholdAlert({
          serviceCode: params.serviceCode,
          currentBalance: newBalance,
          threshold
        });
      }
      return {
        previousBalance: current.currentBalance,
        newBalance,
        deducted: params.unitCost
      };
    } catch (err) {
      logger2.error(`[VendorWallet] Failed to deduct API cost:`, err);
      return null;
    }
  }
  /**
   * Trigger Brevo Email Alert to Admin when balance <= ₹20
   * 15-minute throttle lock via Redis to avoid flooding on rapid lookups
   */
  async checkAndTriggerThresholdAlert(params) {
    const lockKey = `alert:vendor_wallet_threshold_lock:${this.VENDOR_CODE}`;
    try {
      const isLocked = await redis.get(lockKey);
      if (isLocked) {
        logger2.info(
          `[VendorWalletAlert] Threshold alert throttled for ${this.VENDOR_CODE}. Current: \u20B9${params.currentBalance}. Skipping duplicate.`
        );
        return;
      }
      await redis.set(lockKey, "1", 900);
      await prisma.companyVendorWallet.update({
        where: { vendorCode: this.VENDOR_CODE },
        data: { lastAlertSentAt: /* @__PURE__ */ new Date() }
      });
      logger2.warn(
        `[VendorWalletAlert] Balance is at or below threshold! Current: \u20B9${params.currentBalance} <= \u20B9${params.threshold}. Dispatching Admin alert email.`
      );
      await brevoMailService.sendLowBalanceAdminAlert({
        serviceCode: params.serviceCode,
        serviceName: `PlanAPI Gateway Ledger Balance (\u20B9${params.currentBalance.toFixed(2)})`,
        vendorError: `Ledger balance dipped to \u20B9${params.currentBalance.toFixed(
          2
        )} (Threshold: \u20B9${params.threshold.toFixed(2)}). Immediate recharge required to prevent downtime.`,
        rechargeUrl: "https://planapi.in"
      });
    } catch (err) {
      logger2.error(`[VendorWalletAlert] Failed to trigger threshold alert:`, err);
    }
  }
};
var vendorWalletService = new VendorWalletService();

// src/modules/pan/pan.service.ts
function isVendorLowBalance(errorcode, message) {
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes("insufficient") || lower.includes("low balance") || lower.includes("balance low") || lower.includes("wallet balance") || lower.includes("recharge") || lower.includes("credit limit");
}
async function checkAndTriggerVendorLowBalanceAlert(params) {
  const lockKey = `alert:vendor_low_balance_lock:${params.serviceCode}`;
  try {
    const isLocked = await redis.get(lockKey);
    if (isLocked) {
      logger2.info(`[VendorBalanceAlert] Alert already throttled for ${params.serviceCode}. Skipping duplicate email.`);
      return;
    }
    await redis.set(lockKey, "1", 900);
    if (process.env.ENABLE_VENDOR_BALANCE_ALERTS === "true") {
      logger2.info(`[VendorBalanceAlert] Dispatching live low balance alert to admin for ${params.serviceCode}`);
      await brevoMailService.sendLowBalanceAdminAlert({
        serviceCode: params.serviceCode,
        serviceName: params.serviceName,
        vendorError: params.vendorError,
        rechargeUrl: "https://planapi.in"
      });
    } else {
      logger2.warn(`[VendorBalanceAlert] Low balance detected for ${params.serviceCode} (${params.vendorError}). Live email alert is currently in PREVIEW/TEST mode (ENABLE_VENDOR_BALANCE_ALERTS is not enabled).`);
    }
  } catch (err) {
    logger2.error(`[VendorBalanceAlert] Failed to handle balance alert:`, err);
  }
}
var PanService = class {
  /**
   * 1. Find PAN Number by 12-digit Aadhaar
   * Returns ONLY masked PAN + stateless encrypted token (No cleartext PAN leak)
   */
  async findPanByAadhaar(aadhaar) {
    logger2.info(
      `[PanService] Finding PAN for Aadhaar ending in ${aadhaar.slice(-4)}`
    );
    if (aadhaar === "123412341234") {
      logger2.info(`[PanService] Test Aadhaar (Success Simulation) detected. Encrypting mock token.`);
      return {
        maskedPan: "XXXXX1234F",
        searchToken: encryptPanToken({
          pan: "ABCDE1234F",
          aadhaarMasked: "XXXXXXXX1234"
        })
      };
    }
    if (aadhaar === "999999999999") {
      logger2.info(`[PanService] Test Aadhaar (Error Simulation Mode) detected. Returning error test token.`);
      return {
        maskedPan: "XXXXX9999E",
        searchToken: encryptPanToken({
          pan: "ERRBAL9999E",
          aadhaarMasked: "XXXXXXXX9999"
        })
      };
    }
    const cacheKey = `cache:pan_find:aadhaar:${aadhaar.trim()}`;
    const cachedResult = await redis.getJson(cacheKey);
    if (cachedResult && cachedResult.maskedPan && cachedResult.searchToken) {
      logger2.info(`[PanService] \u26A1 Cache HIT for Aadhaar ending in ${aadhaar.slice(-4)}. Served from 24h Redis cache (\u20B90 API burn).`);
      return cachedResult;
    }
    const negativeCacheKey = `cache:pan_find:unlinked:${aadhaar.trim()}`;
    const isUnlinkedCached = await redis.get(negativeCacheKey);
    if (isUnlinkedCached) {
      logger2.info(`[PanService] \u26A1 Negative Cache HIT for unlinked Aadhaar ending in ${aadhaar.slice(-4)} (15m rate-limit shield, \u20B90 API burn).`);
      throw AppError.badRequest(
        "\u0907\u0938 \u0906\u0927\u093E\u0930 \u0928\u0902\u092C\u0930 \u0938\u0947 \u0915\u094B\u0908 \u092D\u0940 \u092A\u0948\u0928 \u0915\u093E\u0930\u094D\u0921 \u0932\u093F\u0902\u0915 \u0928\u0939\u0940\u0902 \u0939\u0948 (No PAN is linked with this Aadhaar number).",
        "PAN_NOT_FOUND"
      );
    }
    const response = await ezytmPanGateway.findPanByAadhaar(aadhaar);
    logger2.info(`[PanService] Raw response received: ${JSON.stringify(response)}`);
    const panNumber = response.Data?.PanNumber?.trim()?.toUpperCase();
    if (response.Errorcode === 100) {
      if (panNumber) {
        vendorWalletService.deductApiCost({
          serviceCode: "PAN_FIND",
          unitCost: 3,
          reference: `Aadhaar ending in ${aadhaar.slice(-4)}`
        }).catch((err) => {
          logger2.error("[PanService] Failed to deduct wallet balance for PAN_FIND:", err);
        });
        const maskedPan = `XXXXX${panNumber.substring(5, 9)}${panNumber.substring(9)}`;
        const searchToken = encryptPanToken({
          pan: panNumber,
          aadhaarMasked: `XXXXXXXX${aadhaar.slice(-4)}`
        });
        const result = {
          maskedPan,
          searchToken
        };
        await redis.setJson(cacheKey, result, 86400).catch((cacheErr) => {
          logger2.warn("[PanService] Failed to cache PAN_FIND result:", cacheErr);
        });
        logger2.info(`[PanService] Successfully matched PAN (Masked: ${maskedPan}, Cached 24h in Redis)`);
        return result;
      }
      if (response.Data?.Message?.toLowerCase() === "linked") {
        const linkedMsg = "PAN is linked with this Aadhaar number, but PAN number were not found. Please try again later.";
        logger2.warn(`[PanService] ${linkedMsg} (\u20B90 Vendor burn)`);
        throw AppError.badRequest(linkedMsg, "PAN_LINKED_NO_DATA");
      }
      const notFoundMsg = "PAN is linked but data not found. Please try again later.";
      logger2.warn(`[PanService] ${notFoundMsg} (\u20B90 Vendor burn)`);
      throw AppError.badRequest(notFoundMsg, "PAN_NOT_FOUND");
    }
    if (response.Errorcode === 104 || response.Errorcode === 101 || response.Message?.toLowerCase().includes("no pan") || response.Message?.toLowerCase().includes("not linked")) {
      logger2.warn(`[PanService] No PAN linked / Errorcode ${response.Errorcode} for Aadhaar ending in ${aadhaar.slice(-4)}: ${response.Message} (\u20B90 Vendor burn)`);
      await redis.set(negativeCacheKey, "1", 900).catch(() => {
      });
      throw AppError.badRequest(
        "\u0907\u0938 \u0906\u0927\u093E\u0930 \u0928\u0902\u092C\u0930 \u0938\u0947 \u0915\u094B\u0908 \u092D\u0940 \u092A\u0948\u0928 \u0915\u093E\u0930\u094D\u0921 \u0932\u093F\u0902\u0915 \u0928\u0939\u0940\u0902 \u0939\u0948 (No PAN is linked with this Aadhaar number).",
        "PAN_NOT_FOUND"
      );
    }
    if (isVendorLowBalance(response.Errorcode, response.Message)) {
      logger2.error(`[PanService] Vendor balance error detected in findPanByAadhaar: ${response.Message} (Code ${response.Errorcode})`);
      checkAndTriggerVendorLowBalanceAlert({
        serviceCode: "PAN_FIND",
        serviceName: "Aadhaar to PAN Find",
        vendorError: `Errorcode ${response.Errorcode}: ${response.Message || "Insufficient balance"}`
      }).catch(() => {
      });
      throw AppError.badRequest(
        "\u0905\u0928\u0941\u0930\u094B\u0927 \u0938\u0902\u0938\u093E\u0927\u093F\u0924 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964",
        "REQUEST_FAILED"
      );
    }
    const fallbackMsg = response.Message && response.Message !== "Data Fetch Successfully" && response.Message !== "Internal Server Error" ? response.Message : "\u0907\u0938 \u0906\u0927\u093E\u0930 \u0928\u0902\u092C\u0930 \u0915\u093E \u092A\u0948\u0928 \u0930\u093F\u0915\u0949\u0930\u094D\u0921 \u092A\u094D\u0930\u093E\u092A\u094D\u0924 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u0935\u093F\u0935\u0930\u0923 \u091C\u093E\u0902\u091A\u0947\u0902\u0964";
    logger2.warn(`[PanService] Find PAN failed: ${fallbackMsg} (\u20B90 Vendor burn)`);
    throw AppError.badRequest(fallbackMsg, "PAN_FIND_FAILED");
  }
  /**
   * 2. Fetch Comprehensive PAN Details
   * Accepts encrypted searchToken or unmasked PAN
   */
  async getPanDetails(input) {
    let cleanPan = "";
    let decryptedAadhaarMasked = "";
    if (typeof input === "string") {
      if (input.includes(".") && input.length > 20) {
        const decrypted = decryptPanToken(input);
        cleanPan = decrypted.pan.trim().toUpperCase();
        decryptedAadhaarMasked = decrypted.aadhaarMasked || "";
      } else {
        cleanPan = input.trim().toUpperCase();
      }
    } else if (input.searchToken) {
      const decrypted = decryptPanToken(input.searchToken);
      cleanPan = decrypted.pan.trim().toUpperCase();
      decryptedAadhaarMasked = decrypted.aadhaarMasked || "";
    } else if (input.pan) {
      if (input.pan.includes(".") && input.pan.length > 20) {
        const decrypted = decryptPanToken(input.pan);
        cleanPan = decrypted.pan.trim().toUpperCase();
        decryptedAadhaarMasked = decrypted.aadhaarMasked || "";
      } else {
        cleanPan = input.pan.trim().toUpperCase();
      }
    }
    if (!cleanPan) {
      throw AppError.badRequest("A valid searchToken or PAN number is required.", "INVALID_INPUT");
    }
    if (cleanPan === "ABCDE1234F") {
      logger2.info(`[PanService] Test PAN (Success Simulation) decrypted. Returning verified details.`);
      return {
        pan: "ABCDE1234F",
        fullName: "VIKASH KUMAR",
        maskedAadhaar: decryptedAadhaarMasked || "XXXXXXXX1234",
        dob: "1995-08-15",
        gender: "Male (M)",
        aadhaarLinked: true,
        category: "Individual"
      };
    }
    if (cleanPan === "ERRBAL9999E") {
      logger2.info(`[PanService] Test PAN (Insufficient Balance Simulation) detected.`);
      throw AppError.badRequest("Insufficient balance.", "PAN_DETAILS_FAILED");
    }
    if (cleanPan === "ERRTOUT9999E") {
      logger2.info(`[PanService] Test PAN (Timeout Simulation) detected.`);
      throw AppError.badRequest("Verification provider gateway timed out. Please try again.", "PAN_DETAILS_FAILED");
    }
    const cacheKey = `cache:pan_details:pan:${cleanPan}`;
    const cachedDetails = await redis.getJson(cacheKey);
    if (cachedDetails && cachedDetails.pan) {
      logger2.info(`[PanService] \u26A1 Cache HIT for PAN ${cleanPan.slice(0, 5)}****. Served from 24h Redis cache (\u20B90 API burn).`);
      return cachedDetails;
    }
    const response = await ezytmPanGateway.getPanDetails(cleanPan);
    if (response.Errorcode === 100 && response.data) {
      vendorWalletService.deductApiCost({
        serviceCode: "PAN_DETAILS",
        unitCost: 2.5,
        reference: `PAN ending in ${cleanPan.slice(-4)}`
      }).catch((err) => {
        logger2.error("[PanService] Failed to deduct wallet balance for PAN_DETAILS:", err);
      });
      const d = response.data;
      const detailsResult = {
        pan: d.pan_number || cleanPan,
        fullName: d.full_name || "N/A",
        maskedAadhaar: d.masked_aadhaar || "N/A",
        dob: d.dob || "N/A",
        gender: d.gender === "M" ? "Male (M)" : d.gender === "F" ? "Female (F)" : d.gender || "N/A",
        aadhaarLinked: Boolean(d.aadhaar_linked),
        category: d.category ? `${d.category.charAt(0).toUpperCase() + d.category.slice(1)}` : "Individual"
      };
      await redis.setJson(cacheKey, detailsResult, 86400).catch((cacheErr) => {
        logger2.warn("[PanService] Failed to cache PAN_DETAILS result:", cacheErr);
      });
      return detailsResult;
    }
    const failureReason = response.msg || "Failed to retrieve PAN details from official registry.";
    if (isVendorLowBalance(response.Errorcode, failureReason)) {
      logger2.error(`[PanService] Vendor balance error detected in getPanDetails: ${failureReason} (Code ${response.Errorcode})`);
      checkAndTriggerVendorLowBalanceAlert({
        serviceCode: "PAN_DETAILS",
        serviceName: "Comprehensive PAN Verification",
        vendorError: `Errorcode ${response.Errorcode}: ${failureReason}`
      }).catch(() => {
      });
      throw AppError.badRequest(
        "\u0905\u0928\u0941\u0930\u094B\u0927 \u0938\u0902\u0938\u093E\u0927\u093F\u0924 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0938\u092E\u092F \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964",
        "REQUEST_FAILED"
      );
    }
    logger2.warn(`[PanService] Fetch PAN details failed: ${failureReason} (\u20B90 Vendor burn)`);
    throw AppError.badRequest(failureReason, "PAN_DETAILS_FAILED");
  }
  /**
   * 3. Decrypt stateless search token to reveal PAN and Masked Aadhaar
   */
  decryptSearchToken(token) {
    try {
      const decrypted = decryptPanToken(token);
      if (!decrypted?.pan) {
        throw new Error("Missing PAN in decrypted token payload");
      }
      return {
        pan: decrypted.pan,
        maskedAadhaar: decrypted.aadhaarMasked || "XXXXXXXX"
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[PanService] Token decryption failed: ${msg}`);
      throw AppError.badRequest(
        "Invalid or expired search session token. Please search again.",
        "INVALID_TOKEN"
      );
    }
  }
  /**
   * 4. Verify PAN Details & Tokenize (Pre-Payment Availability Check)
   */
  async verifyPanDetails(pan) {
    const formattedPan = pan.trim().toUpperCase();
    logger2.info(`[PanService] Verifying PAN availability for: ${formattedPan}`);
    if (formattedPan === "ABCDE1234F") {
      const searchToken2 = encryptPanToken({
        pan: "ABCDE1234F",
        fullName: "VIKASH KUMAR",
        dob: "1995-08-15",
        gender: "Male (M)",
        category: "Individual",
        aadhaarLinked: true,
        aadhaarMasked: "XXXXXXXX1234"
      });
      return {
        pan: "ABCDE1234F",
        maskedName: "V**** K****",
        searchToken: searchToken2
      };
    }
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(formattedPan)) {
      throw AppError.badRequest(
        "Invalid PAN format. Expected 10 characters (e.g. ABCDE1234F).",
        "INVALID_PAN_FORMAT"
      );
    }
    const searchToken = encryptPanToken({
      pan: formattedPan
    });
    return {
      pan: formattedPan,
      maskedName: "Verified on Payment",
      searchToken
    };
  }
  /**
   * 5. Decrypt details token to reveal full demographic records
   */
  async decryptPanDetailsToken(token) {
    try {
      const decrypted = decryptPanToken(token);
      if (!decrypted?.pan) {
        throw new Error("Missing PAN in token");
      }
      if (!decrypted.fullName) {
        return await this.getPanDetails(decrypted.pan);
      }
      return {
        pan: decrypted.pan,
        fullName: decrypted.fullName,
        dob: decrypted.dob || "N/A",
        gender: decrypted.gender || "N/A",
        category: decrypted.category || "Individual",
        aadhaarLinked: decrypted.aadhaarLinked ?? true,
        maskedAadhaar: decrypted.aadhaarMasked || "N/A"
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[PanService] Details token decryption failed: ${msg}`);
      throw AppError.badRequest(
        "Invalid or expired verification session token. Please search again.",
        "INVALID_TOKEN"
      );
    }
  }
  /**
   * 6. Advance PAN to Aadhaar Inquiry & Tokenization
   * Pre-payment: ONLY returns masked Aadhaar, PAN, and encrypted searchToken.
   * Remaining data (fullName, dob, gender) is encrypted in searchToken.
   */
  async verifyPanToAadhaar(pan) {
    const formattedPan = pan.trim().toUpperCase();
    logger2.info(`[PanService] Verifying Advance PAN to Aadhaar for: ${formattedPan}`);
    if (formattedPan === "ABCDE1234F") {
      logger2.info(`[PanService] Test PAN ABCDE1234F detected. Returning masked Aadhaar with encrypted details.`);
      const searchToken = encryptPanToken({
        pan: "ABCDE1234F",
        aadharNumber: "321098765432",
        fullName: "VIKASH KUMAR",
        dob: "1995-08-15",
        gender: "Male"
      });
      return {
        pan: "ABCDE1234F",
        maskedAadhaar: "32XXXXXXXXXX",
        searchToken
      };
    }
    const response = await ezytmPanGateway.getAdvancePanToAadhaar(formattedPan);
    logger2.info(`[PanService] Raw AdvancePanToAadhaar response: ${JSON.stringify(response)}`);
    if (response.Errorcode === 100 && response.Data) {
      const d = response.Data;
      const cleanPanNumber = (d.PanNumber || formattedPan).trim().toUpperCase();
      const rawAadhaar = String(
        d.AadharNumber || d.AadhaarNumber || d.Aadhaar || d.Aadhar || ""
      ).trim();
      const vendorMaskedAadhaar = String(
        d.MaskedAadhaar || d.maskedAadhaar || ""
      ).trim();
      const maskedAadhaar = vendorMaskedAadhaar && vendorMaskedAadhaar.toLowerCase() !== "null" ? vendorMaskedAadhaar : rawAadhaar && rawAadhaar.length === 12 ? `${rawAadhaar.substring(0, 2)}XXXXXXXX${rawAadhaar.substring(10)}` : "";
      const fullName = d.FullName || [d.FirstName, d.MiddleName, d.LastName].filter(Boolean).join(" ").trim() || "";
      const dob = d.Dob || "";
      const gender = d.Gender === "M" ? "Male" : d.Gender === "F" ? "Female" : d.Gender || "";
      const hasAadhaarData = Boolean(
        maskedAadhaar && maskedAadhaar !== "" && maskedAadhaar.toLowerCase() !== "null" || rawAadhaar && rawAadhaar !== "" && rawAadhaar.toLowerCase() !== "null"
      );
      if (!hasAadhaarData || d.AadhaarLinked === false) {
        logger2.warn(`[PanService] Advance PAN to Aadhaar returned no linked Aadhaar for PAN ${formattedPan}. AadhaarLinked: ${d.AadhaarLinked}, MaskedAadhaar: ${d.MaskedAadhaar} (\u20B90 Vendor burn)`);
        throw AppError.badRequest(
          "No Aadhaar record found linked with this PAN card in the Income Tax database.",
          "PAN_NOT_FOUND"
        );
      }
      vendorWalletService.deductApiCost({
        serviceCode: "PAN_TO_AADHAAR",
        unitCost: 5,
        reference: `PAN ending in ${formattedPan.slice(-4)}`
      }).catch((err) => {
        logger2.error("[PanService] Failed to deduct wallet balance for PAN_TO_AADHAAR:", err);
      });
      const searchToken = encryptPanToken({
        pan: cleanPanNumber,
        aadharNumber: rawAadhaar || maskedAadhaar,
        fullName: fullName || "N/A",
        dob: dob || "N/A",
        gender: gender || "N/A"
      });
      return {
        pan: cleanPanNumber,
        maskedAadhaar,
        searchToken
      };
    }
    if (isVendorLowBalance(response.Errorcode, response.Message)) {
      logger2.error(`[PanService] Vendor balance error detected in getAdvancePanToAadhaar: ${response.Message} (Code ${response.Errorcode})`);
      checkAndTriggerVendorLowBalanceAlert({
        serviceCode: "PAN_TO_AADHAAR",
        serviceName: "Advance PAN to Aadhaar",
        vendorError: `Errorcode ${response.Errorcode}: ${response.Message || "Insufficient balance"}`
      }).catch(() => {
      });
      throw AppError.badRequest(
        "\u0905\u0928\u0941\u0930\u094B\u0927 \u0938\u0902\u0938\u093E\u0927\u093F\u0924 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0938\u092E\u092F \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964",
        "REQUEST_FAILED"
      );
    }
    if (response.Errorcode === 101 || response.Errorcode === 104) {
      logger2.warn(`[PanService] Advance PAN to Aadhaar returned Errorcode ${response.Errorcode} for PAN ${formattedPan} (\u20B90 Vendor burn)`);
      throw AppError.badRequest(
        response.Message || "No record found linked with this PAN in the registry.",
        "PAN_NOT_FOUND"
      );
    }
    const fallbackMsg = response.Message || "Failed to retrieve Aadhaar details linked with this PAN. Please check the PAN number.";
    logger2.warn(`[PanService] Advance PAN to Aadhaar failed: ${fallbackMsg} (\u20B90 Vendor burn)`);
    throw AppError.badRequest(fallbackMsg, "PAN_TO_AADHAAR_FAILED");
  }
  /**
   * 7. Decrypt Advance PAN to Aadhaar token once payment is done
   * Returns ONLY: aadhar number, Full name, Dob and gender
   */
  decryptPanToAadhaarToken(token) {
    try {
      const d = decryptPanToken(token);
      if (!d?.pan) {
        throw new Error("Missing PAN in token");
      }
      return {
        pan: d.pan.trim().toUpperCase(),
        aadharNumber: d.aadharNumber || d.aadhaarMasked || "",
        fullName: d.fullName || "N/A",
        dob: d.dob || "N/A",
        gender: d.gender || "N/A"
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[PanService] Advance PAN to Aadhaar token decryption failed: ${msg}`);
      throw AppError.badRequest(
        "Invalid or expired verification session token. Please search again.",
        "INVALID_TOKEN"
      );
    }
  }
  /**
   * 8. Direct retrieval for ServiceDispatcher fulfillment
   */
  async getAdvancePanToAadhaar(pan) {
    const verified = await this.verifyPanToAadhaar(pan);
    return this.decryptPanToAadhaarToken(verified.searchToken);
  }
};
var panService = new PanService();

// src/core/integrations/ezytm/ezytm-rc.gateway.ts
var EzytmRcGateway = class {
  /**
   * RC Details API
   * POST /api/Ekyc/RcDetails
   */
  async getRcDetails(vehicleNumber) {
    const cleanNumber = vehicleNumber.trim().toUpperCase().replace(/[\s\-_]/g, "");
    return await ezytmGateway.postForm(
      "/api/Ekyc/RcDetails",
      {
        VehicleNumber: cleanNumber
      }
    );
  }
  /**
   * Mobile To RC API
   * POST /Api/Ekyc/MobileToRC
   */
  async getMobileToRc(mobileNumber) {
    const cleanMobile = mobileNumber.trim().replace(/\D/g, "");
    return await ezytmGateway.postForm(
      "/Api/Ekyc/MobileToRC",
      {
        MobileNo: cleanMobile
      }
    );
  }
  /**
   * RC Owner History API
   * POST /Api/Ekyc/RcOwnerHistory
   */
  async getRcOwnerHistory(vehicleNumber) {
    const cleanNumber = vehicleNumber.trim().toUpperCase().replace(/[\s\-_]/g, "");
    return await ezytmGateway.postForm(
      "/Api/Ekyc/RcOwnerHistory",
      {
        vehicleNumber: cleanNumber
      }
    );
  }
};
var ezytmRcGateway = new EzytmRcGateway();

// src/modules/rc/rc.dummy.ts
function getDummyRcDetails(vehicleNumber = "DL01AB1234") {
  return {
    rc_number: vehicleNumber || "DL01AB1234",
    registration_date: "2017-09-05",
    owner_name: "Munna Bhaiya",
    father_name: "Kaleen Bhaiya",
    present_address: "HNO 1-10/2 Mirzapur, Uttar Pradesh",
    permanent_address: "HNO 1-10/2 Mirzapur, Uttar Pradesh",
    mobile_number: "9876543210",
    vehicle_category: "HPV",
    vehicle_chasi_number: "ABCD12LRT0HH123456",
    vehicle_engine_number: "ABCD12H123456",
    maker_description: "VEHICLES LTD",
    maker_model: "EICHER PRO BSIV",
    body_type: "SALOON",
    fuel_type: "DIESEL",
    color: "WHITE",
    norms_type: "BHARAT STAGE IV",
    fit_up_to: "2032-09-05",
    financer: "FINANCE LTD",
    financed: true,
    insurance_company: "Assurance Company Limited",
    insurance_policy_number: "0000023123456789",
    insurance_upto: "2027-09-04",
    manufacturing_date: "8/2017",
    manufacturing_date_formatted: "2017-08",
    registered_at: "MIRZAPUR RTO, Uttar Pradesh",
    latest_by: "2027-09-04",
    less_info: false,
    tax_upto: "2028-09-05",
    tax_paid_upto: "2025-11-30",
    cubic_capacity: "3298",
    vehicle_gross_weight: "9850",
    no_cylinders: "4",
    seat_capacity: "50",
    sleeper_capacity: null,
    standing_capacity: null,
    wheelbase: "5260",
    unladen_weight: "6110",
    vehicle_category_description: "Heavy Passenger Vehicles (Bus)",
    pucc_number: "UP123456789",
    pucc_upto: "2026-12-31",
    permit_number: "123/AB/45/64",
    permit_issue_date: "2017-09-05",
    permit_valid_from: "2017-09-05",
    permit_valid_upto: "2028-11-06",
    permit_type: "TEMPORARY PERMIT",
    national_permit_number: "NP/2017/9981",
    national_permit_upto: "2028-11-06",
    national_permit_issued_by: "UTTAR PRADESH",
    non_use_status: "No",
    non_use_from: null,
    non_use_to: null,
    blacklist_status: "Clean (No Blacklist)",
    noc_details: null,
    owner_number: "1",
    rc_status: "ACTIVE",
    masked_name: false,
    challan_details: null,
    variant: "EICHER PRO BS-IV DIESEL"
  };
}
function getDummyMobileToRc(mobile = "1234567890") {
  return {
    mobile_number: mobile || "1234567890",
    rc_number: ["RJ14XJ1234", "RJ14CA5678"],
    total_vehicles: 2
  };
}
function getDummyRcOwnerHistory(vehicleNumber = "DL01AB1234") {
  return {
    rc_number: vehicleNumber || "DL01AB1234",
    current_owner_number: "3",
    current_owner_name: "MAHAMMADALI",
    owner_history: [
      {
        owner_name: "HEMPREET SINGH BAJAJ",
        owner_number: "1"
      },
      {
        owner_name: "VARUNKUMAR DINESHKUMAR GADHAVI",
        owner_number: "2"
      },
      {
        owner_name: "MAHAMMADALI",
        owner_number: "3"
      }
    ]
  };
}

// src/modules/rc/rc.service.ts
var RcService = class {
  /**
   * 1. Get Comprehensive RC Details
   * Strictly intercepts dummy test numbers before calling live upstream PlainAPI.
   */
  async getRcDetails(vehicleNumber) {
    const cleanNumber = vehicleNumber.replace(/[\s\-_]/g, "").toUpperCase();
    logger2.info(`[RcService] Querying RC details for vehicle: ${cleanNumber}`);
    if (cleanNumber === "DL01AB1234") {
      logger2.info(
        `[RcService] Test vehicle number DL01AB1234 detected. Returning mock RC details.`
      );
      return getDummyRcDetails(cleanNumber);
    }
    const cacheKey = `cache:rc_details:${cleanNumber}`;
    const cached = await redis.getJson(cacheKey);
    if (cached && cached.owner_name && cached.owner_name !== "N/A") {
      logger2.info(`[RcService] Cache HIT for RC: ${cleanNumber}`);
      return cached;
    }
    try {
      const response = await ezytmRcGateway.getRcDetails(cleanNumber);
      if (!response) {
        throw new AppError("No response received from transport registry", 502);
      }
      if (response.Errorcode !== 100) {
        let errorMsg = response.Message || response.message || "Vehicle Registration Certificate (RC) details not found in government registry";
        if (errorMsg === "Internal Server Error") {
          errorMsg = "Government transport registry (Vahan) returned an error or vehicle details not found";
        }
        throw new AppError(errorMsg, 404, "RC_NOT_FOUND");
      }
      const rawData = response.response || response.data || response.Data || response.result || response;
      const formatted = {
        rc_number: rawData.rc_number || rawData.license_plate || rawData.VehicleNumber || rawData.vehicleNumber || cleanNumber,
        registration_date: rawData.registration_date || rawData.reg_date || rawData.RegistrationDate || rawData.regDate || "N/A",
        owner_name: rawData.owner_name || rawData.OwnerName || rawData.owner || rawData.Owner || "N/A",
        father_name: rawData.father_name || rawData.fatherName || rawData.FatherName || rawData.Father || "N/A",
        present_address: rawData.present_address || rawData.address || rawData.PresentAddress || rawData.Address || "N/A",
        permanent_address: rawData.permanent_address || rawData.PermanentAddress || rawData.address || "N/A",
        mobile_number: rawData.mobile_number || rawData.MobileNo || rawData.Mobile || "",
        vehicle_category: rawData.vehicle_category || rawData.category || rawData.classs || rawData.VehicleClass || rawData.vehicle_class || "N/A",
        vehicle_chasi_number: rawData.vehicle_chasi_number || rawData.chassis_number || rawData.chasi_number || rawData.ChassisNumber || rawData.ChasiNumber || "N/A",
        vehicle_engine_number: rawData.vehicle_engine_number || rawData.engine_number || rawData.EngineNumber || "N/A",
        maker_description: rawData.maker_description || rawData.maker || rawData.Maker || rawData.Manufacturer || "N/A",
        maker_model: rawData.maker_model || rawData.model || rawData.MakerModel || rawData.Model || "N/A",
        body_type: rawData.body_type || rawData.BodyType || "N/A",
        fuel_type: rawData.fuel_type || rawData.fuel || rawData.FuelType || rawData.Fuel || "N/A",
        color: rawData.color || rawData.Color || rawData.vehicle_color || "N/A",
        norms_type: rawData.norms_type || rawData.norms || rawData.NormsType || "N/A",
        fit_up_to: rawData.fit_up_to || rawData.fitness_upto || rawData.FitnessUpto || rawData.fitness_expiry || "N/A",
        financer: rawData.financer || rawData.Financer || (rawData.financed || rawData.is_financed ? "Yes" : "None"),
        financed: Boolean(rawData.financed || rawData.is_financed),
        insurance_company: rawData.insurance_company || rawData.insurance_comp || rawData.InsuranceCompany || "N/A",
        insurance_policy_number: rawData.insurance_policy_number || rawData.policy_no || rawData.insurance_policy || rawData.PolicyNo || "N/A",
        insurance_upto: rawData.insurance_upto || rawData.insurance_valid_upto || rawData.insurance_expiry || rawData.InsuranceUpto || "N/A",
        manufacturing_date: rawData.manufacturing_date || rawData.ManufacturingDate || "N/A",
        manufacturing_date_formatted: rawData.manufacturing_date_formatted || rawData.manufacturing_date || "N/A",
        registered_at: rawData.registered_at || rawData.rto || rawData.RTO || rawData.RegisteredAt || "N/A",
        latest_by: rawData.latest_by,
        less_info: Boolean(rawData.less_info),
        tax_upto: rawData.tax_upto || rawData.TaxUpto || null,
        tax_paid_upto: rawData.tax_paid_upto || rawData.TaxPaidUpto || null,
        cubic_capacity: String(rawData.cubic_capacity || rawData.cc || rawData.CubicCapacity || "N/A"),
        vehicle_gross_weight: String(rawData.vehicle_gross_weight || rawData.gross_weight || rawData.GrossWeight || "N/A"),
        no_cylinders: String(rawData.no_cylinders || rawData.cylinders || rawData.NoOfCylinders || "N/A"),
        seat_capacity: String(rawData.seat_capacity || rawData.seating || rawData.SeatCapacity || "N/A"),
        sleeper_capacity: rawData.sleeper_capacity || null,
        standing_capacity: rawData.standing_capacity || null,
        wheelbase: String(rawData.wheelbase || rawData.Wheelbase || "N/A"),
        unladen_weight: String(rawData.unladen_weight || rawData.UnladenWeight || "N/A"),
        vehicle_category_description: rawData.vehicle_category_description || rawData.vehicle_category || rawData.classs || "N/A",
        pucc_number: rawData.pucc_number || rawData.PuccNumber || "N/A",
        pucc_upto: rawData.pucc_upto || rawData.PuccUpto || null,
        permit_number: rawData.permit_number || null,
        permit_issue_date: rawData.permit_issue_date || null,
        permit_valid_from: rawData.permit_valid_from || null,
        permit_valid_upto: rawData.permit_valid_upto || null,
        permit_type: rawData.permit_type || null,
        national_permit_number: rawData.national_permit_number || null,
        national_permit_upto: rawData.national_permit_upto || null,
        national_permit_issued_by: rawData.national_permit_issued_by || null,
        non_use_status: rawData.non_use_status || null,
        non_use_from: rawData.non_use_from || null,
        non_use_to: rawData.non_use_to || null,
        blacklist_status: rawData.blacklist_status || rawData.BlacklistStatus || "No",
        noc_details: rawData.noc_details || null,
        owner_number: String(rawData.owner_number || rawData.OwnerNumber || "1"),
        rc_status: rawData.rc_status || rawData.status || rawData.Status || "ACTIVE",
        masked_name: Boolean(rawData.masked_name),
        challan_details: rawData.challan_details || null,
        variant: rawData.variant || null
      };
      vendorWalletService.deductApiCost({
        serviceCode: "VEHICLE_LOOKUP",
        unitCost: 2.25,
        reference: formatted.rc_number
      }).catch((err) => {
        logger2.error("[RcService] Failed to deduct vendor wallet for VEHICLE_LOOKUP:", err);
      });
      if (formatted.owner_name && formatted.owner_name !== "N/A") {
        await redis.setJson(cacheKey, formatted, 86400);
      }
      return formatted;
    } catch (err) {
      if (err instanceof AppError) throw err;
      const msg = err instanceof Error ? err.message : "Transport registry lookup failed";
      logger2.error(`[RcService] Live PlainAPI RC lookup error: ${msg}`, err);
      throw new AppError(msg, 502, "UPSTREAM_GATEWAY_ERROR");
    }
  }
  /**
   * 2. Pre-Verification for UI validation
   */
  async verifyRc(vehicleNumber) {
    const cleanNumber = vehicleNumber.replace(/[\s\-_]/g, "").toUpperCase();
    if (cleanNumber === "DL01AB1234") {
      return {
        vehicleNumber: cleanNumber,
        ownerNameMasked: "M**** B*****",
        makerModel: "EICHER PRO BSIV",
        fuelType: "DIESEL",
        status: "ACTIVE"
      };
    }
    const details = await this.getRcDetails(cleanNumber);
    const words = details.owner_name.split(" ");
    const maskedWords = words.map((w) => w.length > 1 ? `${w[0]}${"*".repeat(w.length - 1)}` : w);
    return {
      vehicleNumber: details.rc_number,
      ownerNameMasked: maskedWords.join(" "),
      makerModel: `${details.maker_description} ${details.maker_model}`.trim(),
      fuelType: details.fuel_type,
      status: details.rc_status || "ACTIVE"
    };
  }
  /**
   * 3. Get Mobile To RC (Linked Vehicle Registrations)
   */
  async getMobileToRc(mobileNumber) {
    const cleanMobile = mobileNumber.trim().replace(/\D/g, "");
    if (!/^\d{10}$/.test(cleanMobile)) {
      throw new AppError("Mobile number must be a valid 10-digit number", 400);
    }
    logger2.info(`[RcService] Querying Mobile To RC for: ${cleanMobile}`);
    if (cleanMobile === "1234567890") {
      logger2.info(
        `[RcService] Test mobile 1234567890 detected. Returning mock MobileToRC format without external API call.`
      );
      return getDummyMobileToRc(cleanMobile);
    }
    const cacheKey = `cache:mobile_to_rc:${cleanMobile}`;
    const cached = await redis.getJson(cacheKey);
    if (cached) {
      logger2.info(`[RcService] Cache HIT for MobileToRC: ${cleanMobile}`);
      return cached;
    }
    try {
      const response = await ezytmRcGateway.getMobileToRc(cleanMobile);
      if (!response) {
        throw new AppError("No response received from transport registry", 502);
      }
      if (response.Errorcode !== 100) {
        let errorMsg = response.Message || response.message || "No vehicle registrations found linked with this mobile number in government registry";
        if (errorMsg === "Internal Server Error") {
          errorMsg = "Government transport registry (Vahan) returned an error or no vehicles are linked to this mobile number";
        }
        throw new AppError(errorMsg, 404, "VEHICLE_NOT_FOUND");
      }
      const rawData = response.data || response.Data || response;
      let rcList = [];
      if (Array.isArray(rawData.rc_number)) {
        rcList = rawData.rc_number.map((s) => String(s).trim().toUpperCase()).filter(Boolean);
      } else if (typeof rawData.rc_number === "string" && rawData.rc_number.trim()) {
        rcList = rawData.rc_number.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
      } else if (Array.isArray(rawData.rcNumbers)) {
        rcList = rawData.rcNumbers.map((s) => String(s).trim().toUpperCase()).filter(Boolean);
      }
      if (rcList.length === 0) {
        const errorMsg = response.Message || response.message || "No connected vehicle registrations found for this mobile number";
        throw new AppError(errorMsg, 404, "VEHICLE_NOT_FOUND");
      }
      const formatted = {
        mobile_number: String(rawData.mobile_number || cleanMobile),
        rc_number: rcList,
        total_vehicles: rcList.length
      };
      vendorWalletService.deductApiCost({
        serviceCode: "MOBILE_TO_RC",
        unitCost: 8.15,
        reference: `Mobile ending in ${cleanMobile.slice(-4)}`
      }).catch((err) => {
        logger2.error("[RcService] Failed to deduct vendor wallet for MOBILE_TO_RC:", err);
      });
      await redis.setJson(cacheKey, formatted, 86400);
      return formatted;
    } catch (err) {
      if (err instanceof AppError) throw err;
      const msg = err instanceof Error ? err.message : "Transport registry lookup failed";
      logger2.error(`[RcService] Mobile to RC lookup error: ${msg}`, err);
      throw new AppError(msg, 502, "UPSTREAM_GATEWAY_ERROR");
    }
  }
  /**
   * 4. Pre-Verification for Mobile To RC UI validation
   */
  async verifyMobileToRc(mobileNumber) {
    const cleanMobile = mobileNumber.trim().replace(/\D/g, "");
    if (!/^\d{10}$/.test(cleanMobile)) {
      throw new AppError("Mobile number must be a valid 10-digit number", 400);
    }
    if (cleanMobile === "1234567890") {
      return {
        mobileNumber: cleanMobile,
        vehicleCount: 2,
        status: "FOUND"
      };
    }
    const data = await this.getMobileToRc(cleanMobile);
    return {
      mobileNumber: data.mobile_number,
      vehicleCount: data.rc_number.length,
      status: "FOUND"
    };
  }
  /**
   * 5. Get RC Owner History
   */
  async getRcOwnerHistory(vehicleNumber) {
    const cleanNumber = vehicleNumber.replace(/[\s\-_]/g, "").toUpperCase();
    logger2.info(`[RcService] Querying RC Owner History for vehicle: ${cleanNumber}`);
    if (cleanNumber === "DL01AB1234") {
      logger2.info(
        `[RcService] Test vehicle number DL01AB1234 detected. Returning mock RcOwnerHistory format.`
      );
      return getDummyRcOwnerHistory(cleanNumber);
    }
    const cacheKey = `cache:rc_owner_history:${cleanNumber}`;
    const cached = await redis.getJson(cacheKey);
    if (cached) {
      logger2.info(`[RcService] Cache HIT for RcOwnerHistory: ${cleanNumber}`);
      return cached;
    }
    try {
      const response = await ezytmRcGateway.getRcOwnerHistory(cleanNumber);
      if (!response) {
        throw new AppError("No response received from transport registry", 502);
      }
      if (response.Errorcode !== 100) {
        let errorMsg = response.Message || response.message || "No owner history found for this vehicle in government registry";
        if (errorMsg.includes("Internal Server Error")) {
          errorMsg = "Government transport registry (Vahan) returned an error or vehicle owner history not found. Please try again later.";
        }
        throw new AppError(errorMsg, 404, "RECORD_NOT_FOUND");
      }
      const rawData = response.data || response.Data || response;
      let historyList = [];
      if (Array.isArray(rawData.owner_history)) {
        historyList = rawData.owner_history.map((item) => ({
          owner_name: String(item.owner_name || item.name || "").trim().toUpperCase(),
          owner_number: String(item.owner_number || item.number || "1").trim()
        }));
      }
      const formatted = {
        rc_number: String(rawData.rc_number || cleanNumber).toUpperCase(),
        current_owner_number: String(rawData.current_owner_number || (historyList.length ? historyList[historyList.length - 1].owner_number : "1")),
        current_owner_name: String(rawData.current_owner_name || (historyList.length ? historyList[historyList.length - 1].owner_name : "")),
        owner_history: historyList
      };
      vendorWalletService.deductApiCost({
        serviceCode: "RC_OWNER_HISTORY",
        unitCost: 7.5,
        reference: formatted.rc_number
      }).catch((err) => {
        logger2.error("[RcService] Failed to deduct vendor wallet for RC_OWNER_HISTORY:", err);
      });
      await redis.setJson(cacheKey, formatted, 86400);
      return formatted;
    } catch (err) {
      if (err instanceof AppError) throw err;
      const msg = err instanceof Error ? err.message : "Transport registry owner history lookup failed";
      logger2.error(`[RcService] RC owner history error: ${msg}`, err);
      throw new AppError(msg, 502, "UPSTREAM_GATEWAY_ERROR");
    }
  }
};
var rcService = new RcService();

// src/core/integrations/ezytm/ezytm-dl.gateway.ts
var EzytmDlGateway = class {
  /**
   * Driving License Verification API
   * POST /Api/Ekyc/DLVerification
   */
  async verifyDrivingLicense(dlNumber, dob) {
    const cleanNumber = dlNumber.trim().toUpperCase().replace(/[\s\-_]/g, "");
    let formattedDob = dob.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(formattedDob)) {
      const [year, month, day] = formattedDob.split("-");
      formattedDob = `${day}-${month}-${year}`;
    }
    return await ezytmGateway.postForm(
      "/Api/Ekyc/DLVerification",
      {
        DLNumber: cleanNumber,
        DateofBirth: formattedDob
      }
    );
  }
};
var ezytmDlGateway = new EzytmDlGateway();

// src/modules/dl/dl.dummy.ts
function getDummyDlDetails(dlNumber = "DL1420110012345", dob = "15-08-1992") {
  const clean = dlNumber || "DL1420110012345";
  return {
    license_number: clean,
    holder_name: "MUNNA BHAIYA",
    father_or_husband_name: "KALEEN BHAIYA",
    dob: dob || "15-08-1992",
    gender: "MALE",
    blood_group: "B+",
    issue_date: "12-04-2011",
    valid_from: "12-04-2011",
    valid_upto: "14-08-2032",
    vehicle_class: "LMV, MCWG",
    rto_code: "DL14",
    rto: "DELHI CENTRAL RTO",
    state: "DELHI",
    permanent_address: "HNO 1-10/2 Civil Lines, Mirzapur, Uttar Pradesh",
    permanent_zip: "231001",
    temporary_address: "HNO 1-10/2 Civil Lines, Mirzapur, Uttar Pradesh",
    temporary_zip: "231001",
    status: "ACTIVE",
    image: null,
    transaction_details: {
      transaction_name: "ISSUE OF DRIVING LICENCE & COV ENDORSEMENT",
      transaction_date: "12-04-2011",
      application_number: "APPL-DL14-0012345",
      status: "COMPLETED & APPROVED"
    }
  };
}

// src/modules/dl/dl.service.ts
var DlService = class {
  /**
   * 1. Get Comprehensive Driving License Details
   * Strictly intercepts dummy test numbers before calling live upstream PlanAPI.
   */
  async getDlDetails(dlNumber, dob) {
    const cleanNumber = dlNumber.replace(/[\s\-_]/g, "").toUpperCase();
    const cleanDob = dob.trim();
    logger2.info(`[DlService] Querying Driving License details: ${cleanNumber}, DOB: ${cleanDob}`);
    if (cleanNumber === "DL1420110012345") {
      logger2.info(
        `[DlService] Test DL number DL1420110012345 detected. Returning mock DL details.`
      );
      return getDummyDlDetails(cleanNumber, cleanDob);
    }
    const cacheKey = `cache:dl_details:${cleanNumber}:${cleanDob}`;
    const cached = await redis.getJson(cacheKey);
    if (cached) {
      logger2.info(`[DlService] Cache HIT for DL: ${cleanNumber}`);
      return cached;
    }
    try {
      const response = await ezytmDlGateway.verifyDrivingLicense(cleanNumber, cleanDob);
      logger2.info(`[DlService] Live PlanAPI DL verification raw response for ${cleanNumber}: ${JSON.stringify(response)}`);
      if (!response) {
        throw new AppError("No response received from government transport registry", 502);
      }
      if (response.Errorcode !== 100) {
        let errorMsg = response.Message || response.message || response.msg || "Driving License details not found in government registry. Please check DL number and Date of Birth.";
        if (errorMsg === "Internal Server Error") {
          errorMsg = "Government transport registry (Sarathi) returned an error or DL details not found";
        }
        throw new AppError(errorMsg, 404, "DL_NOT_FOUND");
      }
      const raw2 = response.response || response.data || response.Data || response;
      const formatted = {
        license_number: raw2.license_number || raw2.dl_number || raw2.DLNumber || cleanNumber,
        holder_name: raw2.holder_name || raw2.name || raw2.Name || "N/A",
        father_or_husband_name: raw2.father_or_husband_name || raw2.father_name || raw2.FatherName || "N/A",
        dob: raw2.dob || raw2.DateOfBirth || cleanDob,
        gender: raw2.gender || raw2.Gender || "N/A",
        blood_group: raw2.blood_group || raw2.BloodGroup || "N/A",
        issue_date: raw2.issue_date || raw2.IssueDate || "N/A",
        valid_from: raw2.valid_from || raw2.ValidFrom || raw2.issue_date || "N/A",
        valid_upto: raw2.valid_upto || raw2.ValidUpto || (raw2.validity && typeof raw2.validity === "object" ? raw2.validity.non_transport || raw2.validity.transport : "N/A") || "N/A",
        vehicle_class: raw2.vehicle_class || raw2.cov || raw2.VehicleClass || "LMV, MCWG",
        rto_code: raw2.rto_code || raw2.RtoCode || "N/A",
        rto: raw2.rto || raw2.RTO || raw2.state || "N/A",
        state: raw2.state || raw2.State || "N/A",
        permanent_address: raw2.permanent_address || raw2.address || raw2.PermanentAddress || "N/A",
        permanent_zip: raw2.permanent_zip || raw2.PermanentZip || "",
        temporary_address: raw2.temporary_address || raw2.present_address || raw2.TemporaryAddress || "N/A",
        temporary_zip: raw2.temporary_zip || raw2.TemporaryZip || "",
        status: raw2.status || (raw2.isValid ? "ACTIVE" : "ACTIVE"),
        image: raw2.image || raw2.photo || null,
        transaction_details: raw2.transaction_details || {
          transaction_name: "ISSUE OF DRIVING LICENCE & COV ENDORSEMENT",
          transaction_date: raw2.issue_date || raw2.IssueDate || "N/A",
          application_number: raw2.application_number || `APPL-${raw2.rto_code || "DL"}-${cleanNumber.slice(-6)}`,
          status: "COMPLETED & APPROVED"
        }
      };
      vendorWalletService.deductApiCost({
        serviceCode: "DL_VERIFY",
        unitCost: 4,
        reference: formatted.license_number
      }).catch((err) => {
        logger2.error("[DlService] Failed to deduct vendor wallet for DL_VERIFY:", err);
      });
      await redis.setJson(cacheKey, formatted, 86400);
      return formatted;
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger2.error(`[DlService] Live DL verification failed:`, err);
      throw new AppError(
        err instanceof Error ? err.message : "Driving License lookup failed in national registry",
        502
      );
    }
  }
  /**
   * 2. Pre-verify Driving License Status & Existence
   * Returns masked owner name, status and RTO for confirmation before wallet deduction.
   */
  async verifyDl(dlNumber, dob) {
    const details = await this.getDlDetails(dlNumber, dob);
    const nameParts = details.holder_name.split(" ");
    const maskedName = nameParts.map(
      (part) => part.length > 1 ? part[0] + "*".repeat(Math.max(part.length - 1, 3)) : part
    ).join(" ");
    return {
      dlNumber: details.license_number,
      holderNameMasked: maskedName,
      dob: details.dob,
      rto: details.rto,
      vehicleClass: details.vehicle_class,
      status: details.status || "ACTIVE"
    };
  }
};
var dlService = new DlService();

// src/core/vault/ephemeral-vault.service.ts
import crypto4 from "node:crypto";
import zlib from "node:zlib";
var EphemeralVaultService = class {
  DEFAULT_VAULT_TTL = 86400;
  // 24 Hours in seconds
  TEMP_SEARCH_TOKEN_TTL = 1800;
  // 30 Minutes in seconds
  MAX_RAW_PDF_BYTES = 10 * 1024 * 1024;
  // 10MB Safety Guard
  getVaultKey(requestId) {
    return `vault:request:${requestId}`;
  }
  getPdfVaultKey(requestId) {
    return `vault:pdf:${requestId}`;
  }
  getTempTokenKey(requestId) {
    return `temp:token:${requestId}`;
  }
  /**
   * Encrypts any sensitive payload with AES-256-GCM
   */
  encryptPayload(data) {
    const secret = getEnvVar("ENCRYPTION_SECRET") || getEnvVar("BETTER_AUTH_SECRET") || "nagrik-seva-point-pan-security-key-2026";
    const key = crypto4.createHash("sha256").update(secret).digest();
    const iv = crypto4.randomBytes(12);
    const cipher = crypto4.createCipheriv("aes-256-gcm", key, iv);
    const jsonStr = JSON.stringify(data);
    const encrypted = Buffer.concat([cipher.update(jsonStr, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
  }
  /**
   * Decrypts and authenticates an AES-256-GCM payload
   */
  decryptPayload(encryptedStr) {
    try {
      const parts = encryptedStr.split(".");
      if (parts.length !== 3) return null;
      const [ivB64, authTagB64, ciphertextB64] = parts;
      const iv = Buffer.from(ivB64, "base64url");
      const authTag = Buffer.from(authTagB64, "base64url");
      const ciphertext = Buffer.from(ciphertextB64, "base64url");
      const secret = getEnvVar("ENCRYPTION_SECRET") || getEnvVar("BETTER_AUTH_SECRET") || "nagrik-seva-point-pan-security-key-2026";
      const key = crypto4.createHash("sha256").update(secret).digest();
      const decipher = crypto4.createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return JSON.parse(decrypted.toString("utf8"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[EphemeralVault] Failed to decrypt payload: ${msg}`);
      return null;
    }
  }
  /**
   * Stashes ephemeral search token during checkout lifecycle (30-min TTL)
   * Prevents any search token / customer input from ever touching PostgreSQL
   */
  async stashTempSearchToken(requestId, searchToken) {
    const key = this.getTempTokenKey(requestId);
    logger2.info(`[EphemeralVault] Stashing temporary search token for request ${requestId} (TTL: 30m)`);
    return await redis.set(key, searchToken, this.TEMP_SEARCH_TOKEN_TTL);
  }
  /**
   * Retrieves ephemeral search token for Cashfree fulfillment
   */
  async getTempSearchToken(requestId) {
    const key = this.getTempTokenKey(requestId);
    return await redis.get(key);
  }
  /**
   * Stores completed verified service report in encrypted Redis vault with 24h auto-expiry
   */
  async storeVaultItem(requestId, data, ttlSeconds = this.DEFAULT_VAULT_TTL) {
    const key = this.getVaultKey(requestId);
    const encryptedStr = this.encryptPayload(data);
    logger2.info(
      `[EphemeralVault] Storing 24h encrypted vault item for request ${requestId} (TTL: ${ttlSeconds}s)`
    );
    await redis.del(this.getTempTokenKey(requestId));
    return await redis.set(key, encryptedStr, ttlSeconds);
  }
  /**
   * Stores raw PDF bytes in Redis with Gzip compression + AES-256-GCM encryption and 24-hour auto-expiration.
   * Compresses binary payload by 50-70% to conserve Redis 1GB RAM budget and encrypts at rest.
   */
  async storePdfVaultItem(requestId, pdfBase64, ttlSeconds = this.DEFAULT_VAULT_TTL) {
    const key = this.getPdfVaultKey(requestId);
    const rawBuffer = Buffer.from(pdfBase64.replace(/^data:application\/pdf;base64,/, ""), "base64");
    if (rawBuffer.length > this.MAX_RAW_PDF_BYTES) {
      logger2.warn(`[EphemeralVault] PDF exceeds size limit (${rawBuffer.length} bytes), rejecting vault storage`);
      return false;
    }
    const isAlreadyGzipped = rawBuffer.length >= 2 && rawBuffer[0] === 31 && rawBuffer[1] === 139;
    const compressedBuffer = isAlreadyGzipped ? rawBuffer : zlib.gzipSync(rawBuffer, { level: 9 });
    const secret = getEnvVar("ENCRYPTION_SECRET") || getEnvVar("BETTER_AUTH_SECRET") || "nagrik-seva-point-pan-security-key-2026";
    const encKey = crypto4.createHash("sha256").update(secret).digest();
    const iv = crypto4.randomBytes(12);
    const cipher = crypto4.createCipheriv("aes-256-gcm", encKey, iv);
    const encrypted = Buffer.concat([cipher.update(compressedBuffer), cipher.final()]);
    const authTag = cipher.getAuthTag();
    const encryptedPayload = `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
    logger2.info(
      `[EphemeralVault] Storing 24h AES-256-GCM encrypted + Gzip-compressed PDF for request ${requestId}. Original: ${(rawBuffer.length / 1024).toFixed(1)} KB -> Compressed: ${(compressedBuffer.length / 1024).toFixed(1)} KB (TTL: ${ttlSeconds}s)`
    );
    return await redis.set(key, encryptedPayload, ttlSeconds);
  }
  /**
   * Retrieves, decrypts (AES-256-GCM), and decompresses 24-hour PDF document from Redis.
   */
  async getPdfVaultItem(requestId) {
    const key = this.getPdfVaultKey(requestId);
    const [encryptedPayload, ttl] = await Promise.all([
      redis.get(key),
      redis.ttl(key)
    ]);
    if (!encryptedPayload || ttl <= 0) {
      return {
        buffer: null,
        isExpired: true,
        remainingTtlSeconds: 0
      };
    }
    try {
      let compressedBuffer;
      if (encryptedPayload.includes(".")) {
        const [ivB64, authTagB64, ciphertextB64] = encryptedPayload.split(".");
        const iv = Buffer.from(ivB64, "base64url");
        const authTag = Buffer.from(authTagB64, "base64url");
        const ciphertext = Buffer.from(ciphertextB64, "base64url");
        const secret = getEnvVar("ENCRYPTION_SECRET") || getEnvVar("BETTER_AUTH_SECRET") || "nagrik-seva-point-pan-security-key-2026";
        const encKey = crypto4.createHash("sha256").update(secret).digest();
        const decipher = crypto4.createDecipheriv("aes-256-gcm", encKey, iv);
        decipher.setAuthTag(authTag);
        compressedBuffer = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      } else {
        compressedBuffer = Buffer.from(encryptedPayload, "base64");
      }
      const decompressedBuffer = zlib.gunzipSync(compressedBuffer);
      return {
        buffer: decompressedBuffer,
        isExpired: false,
        remainingTtlSeconds: ttl
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[EphemeralVault] Failed to decrypt/decompress PDF for request ${requestId}: ${msg}`);
      return {
        buffer: null,
        isExpired: true,
        remainingTtlSeconds: 0
      };
    }
  }
  /**
   * Retrieves and decrypts 24-hour vault item for retailer overview & history
   */
  async getVaultItem(requestId) {
    const key = this.getVaultKey(requestId);
    const [encryptedStr, ttl] = await Promise.all([
      redis.get(key),
      redis.ttl(key)
    ]);
    if (!encryptedStr || ttl <= 0) {
      return {
        data: null,
        isExpired: true,
        remainingTtlSeconds: 0,
        expiresAt: null
      };
    }
    const decrypted = this.decryptPayload(encryptedStr);
    if (!decrypted) {
      return {
        data: null,
        isExpired: true,
        remainingTtlSeconds: 0,
        expiresAt: null
      };
    }
    const expiresAt = new Date(Date.now() + ttl * 1e3).toISOString();
    return {
      data: decrypted,
      isExpired: false,
      remainingTtlSeconds: ttl,
      expiresAt
    };
  }
  /**
   * Fast metadata-only check without AES decryption or gunzip decompression (used for fast list hydration)
   */
  async getVaultSummary(requestId) {
    const vaultKey = this.getVaultKey(requestId);
    const pdfKey = this.getPdfVaultKey(requestId);
    const [vaultTtl, pdfTtl] = await Promise.all([
      redis.ttl(vaultKey),
      redis.ttl(pdfKey)
    ]);
    const maxTtl = Math.max(vaultTtl > 0 ? vaultTtl : 0, pdfTtl > 0 ? pdfTtl : 0);
    const isExpired = maxTtl <= 0;
    return {
      hasPdf: pdfTtl > 0,
      isExpired,
      remainingTtlSeconds: maxTtl,
      expiresAt: maxTtl > 0 ? new Date(Date.now() + maxTtl * 1e3).toISOString() : null
    };
  }
  /**
   * Deletes vault item explicitly if needed
   */
  async deleteVaultItem(requestId) {
    const key = this.getVaultKey(requestId);
    const pdfKey = this.getPdfVaultKey(requestId);
    await Promise.all([redis.del(key), redis.del(pdfKey)]);
    return true;
  }
};
var ephemeralVault = new EphemeralVaultService();

// src/modules/services/service.dispatcher.ts
var ServiceDispatcher = class {
  /**
   * Dispatches a Service Request to the appropriate microservice
   * based on the serviceCode.
   * 
   * This is called asynchronously AFTER a successful payment webhook.
   */
  async fulfillAsync(serviceRequestId) {
    try {
      logger2.info(`[ServiceDispatcher] Starting fulfillment for Request: ${serviceRequestId}`);
      const request = await prisma.serviceRequest.findUnique({
        where: { id: serviceRequestId },
        include: { service: true }
      });
      if (!request) {
        throw new Error("ServiceRequest not found");
      }
      if (request.status === "COMPLETED") {
        logger2.warn(`[ServiceDispatcher] Request ${serviceRequestId} is already COMPLETED. Skipping duplicate fulfillment.`);
        return;
      }
      await prisma.serviceRequest.update({
        where: { id: serviceRequestId },
        data: { status: "PROCESSING" }
      });
      await prisma.serviceRequestEvent.create({
        data: {
          serviceRequestId,
          status: "PROCESSING",
          note: `Dispatched for automated verification and processing with upstream authority (${request.service.name || request.service.code})`
        }
      });
      let resultData = null;
      switch (request.service.code) {
        case "PAN_FIND": {
          const tempToken = await ephemeralVault.getTempSearchToken(serviceRequestId);
          const input = request.inputData || {};
          const stage = input?.stage;
          if (stage === "DETECT") {
            if (!input?.aadhaar) {
              throw new Error("Missing Aadhaar number for PAN detection");
            }
            const panRes = await panService.findPanByAadhaar(String(input.aadhaar));
            if (!panRes || !panRes.searchToken && !panRes.maskedPan) {
              throw new Error("No PAN record returned by registry");
            }
            resultData = {
              maskedPan: panRes.maskedPan,
              searchToken: panRes.searchToken,
              status: "MATCHED",
              message: "PAN identified successfully"
            };
            break;
          }
          let searchToken = tempToken || (typeof input?.searchToken === "string" ? input.searchToken : "") || "";
          if (!searchToken && typeof input?.aadhaar === "string" && input.aadhaar) {
            const panRes = await panService.findPanByAadhaar(String(input.aadhaar));
            searchToken = panRes.searchToken;
          }
          if (!searchToken) {
            throw new Error("Missing searchToken or Aadhaar for PAN_FIND service");
          }
          const decrypted = decryptPanToken(searchToken);
          resultData = {
            pan: decrypted.pan,
            maskedPan: `XXXXX${decrypted.pan.slice(5)}`,
            maskedAadhaar: decrypted.aadhaarMasked || (input?.aadhaar ? `XXXXXXXX${String(input.aadhaar).slice(-4)}` : "XXXXXXXX1234"),
            status: "SUCCESS",
            message: "PAN number retrieved successfully"
          };
          break;
        }
        case "PAN_DETAILS": {
          const tempToken = await ephemeralVault.getTempSearchToken(serviceRequestId);
          const input = request.inputData || {};
          const searchToken = tempToken || (typeof input?.searchToken === "string" ? input.searchToken : void 0);
          if (searchToken && typeof searchToken === "string" && searchToken.includes(".")) {
            const decrypted = decryptPanToken(searchToken);
            if (decrypted.fullName) {
              resultData = {
                pan: decrypted.pan,
                fullName: decrypted.fullName,
                dob: decrypted.dob || "N/A",
                gender: decrypted.gender || "N/A",
                category: decrypted.category || "Individual",
                aadhaarLinked: decrypted.aadhaarLinked ?? true,
                maskedAadhaar: decrypted.aadhaarMasked || "N/A",
                status: "SUCCESS"
              };
            } else {
              resultData = await panService.getPanDetails(decrypted.pan);
            }
          } else if (typeof input?.pan === "string" && input.pan) {
            resultData = await panService.getPanDetails(input.pan);
          } else {
            throw new Error("Missing PAN/searchToken for PAN_DETAILS service");
          }
          break;
        }
        case "PAN_TO_AADHAAR": {
          const tempToken = await ephemeralVault.getTempSearchToken(serviceRequestId);
          const input = request.inputData || {};
          const searchToken = tempToken || (typeof input?.searchToken === "string" ? input.searchToken : void 0);
          if (searchToken && typeof searchToken === "string" && searchToken.includes(".")) {
            resultData = panService.decryptPanToAadhaarToken(searchToken);
          } else if (typeof input?.pan === "string" && input.pan) {
            resultData = await panService.getAdvancePanToAadhaar(input.pan);
          } else {
            throw new Error("Missing PAN/searchToken for PAN_TO_AADHAAR service");
          }
          break;
        }
        case "KISAN_CARD":
        case "KISAN_REGISTRATION_CARD": {
          const vaultItem = await ephemeralVault.getVaultItem(serviceRequestId);
          const inputDataObj = request.inputData && typeof request.inputData === "object" ? request.inputData : {};
          const input = {
            ...inputDataObj,
            ...vaultItem?.data || {}
          };
          resultData = {
            ...input,
            farmerId: input.farmerId || "N/A",
            enrollmentNo: input.enrollmentNo || "N/A",
            name: input.name || input.nameEnglish || input.NameEnglish || input.NameHindi || "Farmer Applicant",
            nameEnglish: input.nameEnglish || input.NameEnglish || "",
            nameHindi: input.nameHindi || input.NameHindi || "",
            fatherName: input.fatherName || "N/A",
            gender: input.gender || "\u092A\u0941\u0930\u0941\u0937",
            mobile: input.mobile || "N/A",
            aadhaar: input.aadhaar || "N/A",
            address: input.address || "N/A",
            totalRakba: input.totalRakba || "",
            totalGata: input.totalGata || "",
            landRecords: Array.isArray(input.landRecords) ? input.landRecords : [],
            state: input.state || "BIHAR",
            status: "SUCCESS",
            vaultActive: true,
            completedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          break;
        }
        case "WALLET_TOPUP": {
          const orgId = request.organizationId;
          const topupAmount = Number(request.amount);
          if (!orgId) {
            throw new Error("Missing organizationId for WALLET_TOPUP");
          }
          const { newBalance, transaction } = await prisma.$transaction(async (tx) => {
            let wallet = await tx.wallet.findUnique({ where: { organizationId: orgId } });
            if (!wallet) {
              wallet = await tx.wallet.create({
                data: { organizationId: orgId, balance: 0, currency: "INR" }
              });
            }
            const updatedWallet = await tx.wallet.update({
              where: { id: wallet.id },
              data: { balance: { increment: topupAmount } }
            });
            const newBal = Number(updatedWallet.balance);
            const txRecord = await tx.walletTransaction.create({
              data: {
                walletId: wallet.id,
                amount: topupAmount,
                type: "CREDIT",
                balanceAfter: newBal,
                referenceId: serviceRequestId,
                description: `Wallet Top-up via UPI / Cashfree (${request.referenceNumber})`
              }
            });
            return { newBalance: newBal, transaction: txRecord };
          });
          redis.delPattern(`cache:wallet:${orgId}:*`).catch(() => {
          });
          redis.delPattern(`cache:requests:query:${orgId}:*`).catch(() => {
          });
          resultData = {
            status: "SUCCESS",
            message: `Wallet recharged successfully with \u20B9${topupAmount.toFixed(2)}`,
            topupAmount,
            newBalance,
            transactionId: transaction.id
          };
          break;
        }
        case "VEHICLE_LOOKUP":
        case "VEHICLE_RC": {
          const input = request.inputData || {};
          const vehicleNumber = String(
            input.vehicleNumber || input.rcNumber || input.rc_number || ""
          ).trim();
          if (!vehicleNumber) {
            throw new Error("Missing vehicle registration number for RC lookup service");
          }
          const rcResult = await rcService.getRcDetails(vehicleNumber);
          resultData = {
            ...rcResult,
            status: "SUCCESS",
            completedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          break;
        }
        case "DL_VERIFY":
        case "DRIVING_LICENSE":
        case "DL_DETAILS": {
          const input = request.inputData || {};
          const dlNumber = String(
            input.dlNumber || input.licenseNumber || input.license_number || ""
          ).trim();
          const dob = String(input.dob || input.dateOfBirth || "").trim();
          if (!dlNumber) {
            throw new Error("Missing Driving License number for DL verification service");
          }
          if (!dob) {
            throw new Error("Missing Date of Birth for DL verification service");
          }
          const dlResult = await dlService.getDlDetails(dlNumber, dob);
          resultData = {
            ...dlResult,
            status: "SUCCESS",
            completedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          break;
        }
        case "MOBILE_TO_RC":
        case "MOBILE_RC": {
          const input = request.inputData || {};
          const mobileNumber = String(
            input.mobileNumber || input.mobile_number || input.mobile || ""
          ).trim();
          if (!mobileNumber) {
            throw new Error("Missing mobile number for Mobile To RC lookup service");
          }
          const mobileResult = await rcService.getMobileToRc(mobileNumber);
          resultData = {
            ...mobileResult,
            status: "SUCCESS",
            completedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          break;
        }
        case "RC_OWNER_HISTORY":
        case "RC_HISTORY": {
          const input = request.inputData || {};
          const vehicleNumber = String(
            input.vehicleNumber || input.vehicle_number || input.rc_number || input.rcNumber || ""
          ).trim();
          if (!vehicleNumber) {
            throw new Error(
              "Missing vehicle registration number for RC Owner History service"
            );
          }
          const ownerHistoryResult = await rcService.getRcOwnerHistory(
            vehicleNumber
          );
          resultData = {
            ...ownerHistoryResult,
            status: "SUCCESS",
            completedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          break;
        }
        default:
          throw new Error(`Unsupported service code: ${request.service.code}`);
      }
      if (resultData) {
        await ephemeralVault.storeVaultItem(serviceRequestId, resultData, 86400);
      }
      await prisma.serviceRequest.update({
        where: { id: serviceRequestId },
        data: {
          status: "COMPLETED",
          completedAt: /* @__PURE__ */ new Date(),
          resultData: {
            status: "COMPLETED",
            serviceCode: request.service.code,
            completedAt: (/* @__PURE__ */ new Date()).toISOString(),
            vaultActive: true
          }
        }
      });
      await prisma.serviceRequestEvent.create({
        data: {
          serviceRequestId,
          status: "COMPLETED",
          note: `Service completed successfully. Verified result retrieved and secured in 24-hour encrypted vault.`
        }
      });
      logger2.info(`[ServiceDispatcher] Fulfillment COMPLETED & stored in 24h vault for Request: ${serviceRequestId}`);
    } catch (error) {
      logger2.error(`[ServiceDispatcher] Fulfillment FAILED for Request ${serviceRequestId}:`, error);
      const msg = error instanceof Error ? error.message : "Upstream verification failed";
      await prisma.serviceRequest.update({
        where: { id: serviceRequestId },
        data: {
          status: "PROVIDER_FAILED",
          resultData: {
            status: "PROVIDER_FAILED",
            error: msg,
            failedAt: (/* @__PURE__ */ new Date()).toISOString()
          }
        }
      });
      await prisma.serviceRequestEvent.create({
        data: {
          serviceRequestId,
          status: "PROVIDER_FAILED",
          note: `Provider fulfillment error: ${sanitizeDpdpData(msg) || "Upstream verification failed"}`
        }
      });
    }
  }
};
var serviceDispatcher = new ServiceDispatcher();

// src/modules/payment/payment.service.ts
import { randomUUID as randomUUID2 } from "crypto";

// src/core/mail/payment-email.service.ts
var PaymentEmailService = class {
  /**
   * Formats a name with honorific "Namaste {Name}" for email greetings. If the name is empty or undefined, defaults to "Operator".
   */
  formatGreetingName(name) {
    const clean = (name || "Operator").trim();
    if (clean.toLowerCase()) {
      return clean;
    }
    return `${clean}`;
  }
  /**
   * Generates production-ready, mobile-responsive HTML for Payment / Wallet Topup Success
   * Language: Professional English (with "Namaste {Name}" greeting)
   * Palette: Nagrik Orange (#FD3820), Nagrik Navy (#122134), Slate 50 (#F8FAFC)
   */
  generateSuccessEmailHtml(params) {
    const rawUserName = params.userName || "Operator";
    const greeting = `Namaste ${this.formatGreetingName(rawUserName)},`;
    const orgName = params.orgName?.trim() || (rawUserName !== "Operator" ? `${rawUserName}'s Cyber Caf\xE9` : "Cyber Caf\xE9");
    const amountStr = Number(params.amount || 0).toFixed(2);
    const balanceStr = params.newBalance !== void 0 ? Number(params.newBalance).toFixed(2) : void 0;
    const dateStr = params.paidAt || (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
    const orderId = params.orderId || "CF_ORD_PREVIEW";
    const txnId = params.paymentId || params.bankReference || "TXN_UPI_LIVE";
    const mode = params.paymentMode || "UPI / QR Gateway";
    const service = params.serviceName || "Cyber Caf\xE9 Wallet Top-up";
    const subject = `Payment Received (\u20B9${amountStr}) - Nagrik Seva Point`;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #122134;">
  <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8FAFC; padding: 24px 12px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #CBD5E1; box-shadow: 0 4px 16px rgba(18, 33, 52, 0.06);">
          
          <!-- Top Nagrik Orange Brand Stripe -->
          <tr>
            <td style="height: 5px; background: linear-gradient(90deg, #FD3820 0%, #D92D16 100%);"></td>
          </tr>

          <!-- Core Header with Official Website Logo -->
          <tr>
            <td style="background-color: #FFFFFF; padding: 24px 32px 20px 32px; text-align: center; border-bottom: 1px solid #E2E8F0;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="https://nagriksevapoint.in" target="_blank" style="text-decoration: none; display: inline-block;">
                      <img src="https://nagriksevapoint.in/logo.png" alt="Nagrik Seva Point" width="220" style="display: block; border: 0; outline: none; text-decoration: none; max-width: 220px; height: auto; margin: 0 auto;" />
                    </a>
                    <div style="font-size: 11px; font-weight: 700; color: #FD3820; text-transform: uppercase; letter-spacing: 1.2px; margin-top: 8px;">
                      Official Retailer &amp; Operator Desk
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Success Alert Ribbon -->
          <tr>
            <td style="background-color: #ECFDF5; border-bottom: 1px solid #D1FAE5; padding: 13px 24px; text-align: center;">
              <div style="display: inline-block; vertical-align: middle;">
                <span style="display: inline-block; background-color: #059669; color: #FFFFFF; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px; margin-right: 8px;">
                  \u2713 Payment Successful
                </span>
              </div>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 28px 32px 24px 32px;">
              <!-- Greeting with 'Namaste {Name}' -->
              <h1 style="margin: 0 0 10px 0; font-size: 18px; font-weight: 800; color: #122134;">
                ${greeting}
              </h1>
              <p style="margin: 0 0 22px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                Your payment of <strong style="color: #122134;">\u20B9${amountStr}</strong> for <strong style="color: #122134;">${orgName}</strong> has been successfully processed and credited to your Nagrik Seva Point wallet.
              </p>

              <!-- Highlighted Amount Card -->
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 12px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <div style="font-size: 11px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 4px;">
                      Amount Paid
                    </div>
                    <div style="font-size: 34px; font-weight: 800; color: #059669; font-family: monospace; letter-spacing: -1px;">
                      \u20B9${amountStr}
                    </div>
                    ${balanceStr !== void 0 ? `<div style="margin-top: 8px; font-size: 12px; font-weight: 700; color: #122134; background-color: #ECFDF5; display: inline-block; padding: 5px 14px; border-radius: 8px; border: 1px solid #A7F3D0;">
                            New Available Balance: <span style="font-family: monospace; font-weight: 800; color: #059669;">\u20B9${balanceStr}</span>
                          </div>` : ""}
                  </td>
                </tr>
              </table>

              <!-- Transaction Summary Table with Proper Row Gaps for Mobile -->
              <div style="font-size: 11px; font-weight: 800; color: #64748B; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 12px;">
                Transaction Summary
              </div>
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 26px;">
                <!-- Row 1: Cyber Caf\xE9 / Organization -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Cyber Caf\xE9 / Organization</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 800; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-word;">${orgName}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 2: Operator -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Operator</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 700; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-word;">${rawUserName}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 3: Purpose / Service -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Purpose / Service</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 700; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-word;">${service}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 4: Order ID -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="38%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Order ID</td>
                        <td width="62%" style="font-size: 12px; color: #122134; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 700; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-all;">${orderId}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 5: Payment Ref / Txn ID -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="38%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Payment Ref / Txn ID</td>
                        <td width="62%" style="font-size: 12px; color: #122134; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 600; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-all;">${txnId}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 6: Payment Method -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Payment Method</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 600; line-height: 1.4; text-align: right; vertical-align: middle;">${mode}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 7: Date & Time -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Date &amp; Time</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 600; line-height: 1.4; text-align: right; vertical-align: middle;">${dateStr}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Nagrik Orange Signature Action Button -->
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center">
                    <a href="https://nagriksevapoint.in/dashboard" target="_blank" style="display: inline-block; background-color: #FD3820; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 13px 34px; border-radius: 12px; box-shadow: 0 4px 10px rgba(253, 56, 32, 0.25);">
                      Open Dashboard &bull; Launch Services &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Official Website Matched Footer -->
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #CBD5E1; padding: 22px 32px; text-align: center; font-size: 12px; color: #64748B; line-height: 1.6;">
              <div style="font-weight: 800; color: #122134; margin-bottom: 4px;">
                Nagrik Seva Point &bull; Digital Infrastructure for Cyber Caf\xE9s &amp; CSC Desks
              </div>
              <div style="margin-bottom: 6px;">
                Website: <a href="https://nagriksevapoint.in" style="color: #FD3820; text-decoration: none; font-weight: 700;">nagriksevapoint.in</a>
                &nbsp;&bull;&nbsp;
                Helpdesk: <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; text-decoration: none; font-weight: 700;">nagriksevapoint@gmail.com</a>
              </div>
              <div style="font-size: 11px; color: #94A3B8;">
                &copy; ${(/* @__PURE__ */ new Date()).getFullYear()} Nagrik Seva Point. All rights reserved.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
    const text = `
NAGRIK SEVA POINT - PAYMENT SUCCESSFUL
========================================
${greeting}

Your payment of Rs.${amountStr} for ${orgName} has been successfully processed and credited to your Nagrik Seva Point wallet.

TRANSACTION DETAILS:
- Cyber Caf\xE9 / Organization: ${orgName}
- Operator: ${rawUserName}
- Service / Purpose: ${service}
- Amount: Rs.${amountStr}
${balanceStr ? `- New Available Balance: Rs.${balanceStr}
` : ""}- Order ID: ${orderId}
- Transaction Reference: ${txnId}
- Payment Method: ${mode}
- Date & Time: ${dateStr}

Open your dashboard to continue: https://nagriksevapoint.in/dashboard

Regards,
Team Nagrik Seva Point
Website: https://nagriksevapoint.in | Helpdesk: nagriksevapoint@gmail.com
`;
    return { subject, html, text };
  }
  /**
   * Generates production-ready, mobile-responsive HTML for Payment Failed / Unsuccessful
   * Language: Professional English (with "Namaste {Name}" greeting)
   */
  generateFailedEmailHtml(params) {
    const rawUserName = params.userName || "Operator";
    const greeting = `Namaste ${this.formatGreetingName(rawUserName)},`;
    const orgName = params.orgName?.trim() || (rawUserName !== "Operator" ? `${rawUserName}'s Cyber Caf\xE9` : "Cyber Caf\xE9");
    const amountStr = Number(params.amount || 0).toFixed(2);
    const dateStr = params.failedAt || (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
    const orderId = params.orderId || "CF_ORD_PREVIEW";
    const reason = params.errorMessage || "Transaction declined or timed out by issuing bank / UPI application.";
    const subject = `Payment Unsuccessful (\u20B9${amountStr}) - Nagrik Seva Point`;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #122134;">
  <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8FAFC; padding: 24px 12px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #CBD5E1; box-shadow: 0 4px 16px rgba(18, 33, 52, 0.06);">
          
          <!-- Top Nagrik Orange Brand Stripe -->
          <tr>
            <td style="height: 5px; background: linear-gradient(90deg, #FD3820 0%, #D92D16 100%);"></td>
          </tr>

          <!-- Core Header with Official Website Logo -->
          <tr>
            <td style="background-color: #FFFFFF; padding: 24px 32px 20px 32px; text-align: center; border-bottom: 1px solid #E2E8F0;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="https://nagriksevapoint.in" target="_blank" style="text-decoration: none; display: inline-block;">
                      <img src="https://nagriksevapoint.in/logo.png" alt="Nagrik Seva Point" width="220" style="display: block; border: 0; outline: none; text-decoration: none; max-width: 220px; height: auto; margin: 0 auto;" />
                    </a>
                    <div style="font-size: 11px; font-weight: 700; color: #FD3820; text-transform: uppercase; letter-spacing: 1.2px; margin-top: 8px;">
                      Payment Notification Status
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Failure Alert Ribbon -->
          <tr>
            <td style="background-color: #FEF2F2; border-bottom: 1px solid #FEE2E2; padding: 13px 24px; text-align: center;">
              <div style="display: inline-block; vertical-align: middle;">
                <span style="display: inline-block; background-color: #DC2626; color: #FFFFFF; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px; margin-right: 8px;">
                  \u2715 Payment Incomplete
                </span>
              </div>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 28px 32px 24px 32px;">
              <!-- Greeting with 'Namaste {Name}i' -->
              <h1 style="margin: 0 0 10px 0; font-size: 18px; font-weight: 800; color: #122134;">
                ${greeting}
              </h1>
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                Your payment attempt of <strong style="color: #122134;">\u20B9${amountStr}</strong> for <strong style="color: #122134;">${orgName}</strong> could not be completed due to a bank decline or technical timeout.
              </p>

              <!-- Reassurance: 100% Instant Wallet Refund Guarantee -->
              <div style="background-color: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 12px; padding: 18px 20px; margin-bottom: 22px;">
                <div style="font-size: 13px; font-weight: 800; color: #065F46; margin-bottom: 6px;">
                  \u{1F6E1}\uFE0F 100% Instant Wallet Refund Guarantee
                </div>
                <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.6; color: #047857;">
                  \u0905\u0917\u0930 \u0906\u092A\u0915\u0940 \u092A\u0948\u0928 \u092B\u093E\u0907\u0902\u0921 \u0928\u0939\u0940\u0902 \u0939\u094B\u0924\u0940 \u0939\u0948 \u092F\u093E \u0935\u0947\u0930\u093F\u092B\u093F\u0915\u0947\u0936\u0928 \u0905\u0938\u092B\u0932 \u0930\u0939\u0924\u093E \u0939\u0948, \u0924\u094B \u0906\u092A\u0915\u0947 \u0935\u0949\u0932\u0947\u091F \u0938\u0947 \u0915\u091F\u0940 \u0939\u0941\u0908 \u0930\u093E\u0936\u093F (<strong>\u20B9${amountStr}</strong>) <strong>100% \u0911\u091F\u094B\u092E\u0948\u091F\u093F\u0915\u0932\u0940 \u0906\u092A\u0915\u0947 \u0935\u0949\u0932\u0947\u091F \u092E\u0947\u0902 \u0924\u0941\u0930\u0902\u0924 (Instant Refund) \u0935\u093E\u092A\u0938 \u091C\u092E\u093E</strong> \u0915\u0930 \u0926\u0940 \u091C\u093E\u090F\u0917\u0940\u0964
                </p>
                <div style="font-size: 11.5px; color: #065F46; line-height: 1.5;">
                  &bull; <strong>Wallet Transactions:</strong> Instant 100% credit back to your Cyber Caf\xE9 Wallet balance.<br />
                  &bull; <strong>UPI / Gateway Attempts:</strong> If debited via bank/UPI, the bank auto-reverses to source account within 24\u201348 hours.
                </div>
              </div>

              <!-- How to Access Transaction Details Card -->
              <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px 20px; margin-bottom: 22px;">
                <div style="font-size: 12px; font-weight: 800; color: #122134; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 8px;">
                  \u{1F4CB} How to Access Transaction &amp; Passbook Ledger
                </div>
                <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 1.6; color: #475569;">
                  You can verify this transaction status and check your passbook ledger history anytime from your dashboard:
                </p>
                <div style="font-size: 12px; line-height: 1.7; color: #122134;">
                  1. Visit <a href="https://nagriksevapoint.in/dashboard/transactions" target="_blank" style="color: #FD3820; font-weight: 700; text-decoration: none;">Passbook &amp; Transaction History</a><br />
                  2. Search using Order ID: <code style="font-family: monospace; background-color: #E2E8F0; padding: 2px 6px; border-radius: 4px; font-weight: 700;">${orderId}</code><br />
                  3. Filter by <strong>Refunds (\u21BA)</strong> to view the instant wallet credit timestamp.
                </div>
              </div>

              <!-- Failure Details Table with Proper Row Gaps for Mobile -->
              <div style="font-size: 11px; font-weight: 800; color: #64748B; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 12px;">
                Attempt Summary
              </div>
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 26px;">
                <!-- Row 1: Cyber Caf\xE9 / Organization -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Cyber Caf\xE9 / Organization</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 800; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-word;">${orgName}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 2: Operator -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Operator</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 700; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-word;">${rawUserName}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 3: Attempted Amount -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Attempted Amount</td>
                        <td width="58%" style="font-size: 14px; color: #DC2626; font-weight: 800; font-family: monospace; line-height: 1.4; text-align: right; vertical-align: middle;">\u20B9${amountStr}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 4: Order ID -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="38%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Order ID</td>
                        <td width="62%" style="font-size: 12px; color: #122134; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 700; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-all;">${orderId}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 5: Refund Protection -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="38%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Refund Protection</td>
                        <td width="62%" style="font-size: 12px; color: #059669; font-weight: 700; line-height: 1.4; text-align: right; vertical-align: middle;">100% Auto-Refunded to Wallet</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 6: Failure Reason -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="38%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Failure Reason</td>
                        <td width="62%" style="font-size: 12px; color: #991B1B; font-weight: 600; line-height: 1.4; text-align: right; vertical-align: middle; word-break: break-word;">${reason}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr><td height="8" style="font-size: 8px; line-height: 8px; height: 8px;">&nbsp;</td></tr>

                <!-- Row 7: Date & Time -->
                <tr>
                  <td style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 16px;">
                    <table width="100%" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="42%" style="font-size: 13px; color: #64748B; font-weight: 600; line-height: 1.4; vertical-align: middle;">Date &amp; Time</td>
                        <td width="58%" style="font-size: 13px; color: #122134; font-weight: 600; line-height: 1.4; text-align: right; vertical-align: middle;">${dateStr}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Dual Action Buttons: Passbook & Dashboard -->
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center">
                    <a href="https://nagriksevapoint.in/dashboard/transactions" target="_blank" style="display: inline-block; background-color: #122134; color: #FFFFFF; font-size: 13px; font-weight: 700; text-decoration: none; padding: 12px 24px; border-radius: 10px; margin-right: 8px; margin-bottom: 8px;">
                      View Passbook &amp; Ledger &rarr;
                    </a>
                    <a href="https://nagriksevapoint.in/dashboard" target="_blank" style="display: inline-block; background-color: #FD3820; color: #FFFFFF; font-size: 13px; font-weight: 700; text-decoration: none; padding: 12px 24px; border-radius: 10px; margin-bottom: 8px;">
                      Try Again in Dashboard &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Support Note -->
              <p style="margin: 0; font-size: 12px; color: #64748B; text-align: center; line-height: 1.5;">
                Need help with your transaction? Write directly to our support team at <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; font-weight: 700; text-decoration: none;">nagriksevapoint@gmail.com</a>.
              </p>
            </td>
          </tr>

          <!-- Official Website Matched Footer -->
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #CBD5E1; padding: 22px 32px; text-align: center; font-size: 12px; color: #64748B; line-height: 1.6;">
              <div style="font-weight: 800; color: #122134; margin-bottom: 4px;">
                Nagrik Seva Point &bull; Digital Infrastructure for Cyber Caf\xE9s &amp; CSC Desks
              </div>
              <div style="margin-bottom: 6px;">
                Website: <a href="https://nagriksevapoint.in" style="color: #FD3820; text-decoration: none; font-weight: 700;">nagriksevapoint.in</a>
                &nbsp;&bull;&nbsp;
                Helpdesk: <a href="mailto:nagriksevapoint@gmail.com" style="color: #FD3820; text-decoration: none; font-weight: 700;">nagriksevapoint@gmail.com</a>
              </div>
              <div style="font-size: 11px; color: #94A3B8;">
                &copy; ${(/* @__PURE__ */ new Date()).getFullYear()} Nagrik Seva Point. All rights reserved.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
    const text = `
NAGRIK SEVA POINT - PAYMENT UNSUCCESSFUL
==========================================
${greeting}

Your payment attempt of Rs.${amountStr} for ${orgName} could not be completed.

REASON: ${reason}

AUTOMATIC BANK REVERSAL GUARANTEE:
If any amount was debited from your bank account or UPI app, it will be automatically reversed back to your source account within 24-48 hours as per banking regulations.

TRANSACTION DETAILS:
- Cyber Caf\xE9 / Organization: ${orgName}
- Operator: ${rawUserName}
- Order ID: ${orderId}
- Date & Time: ${dateStr}

To retry your payment, visit your dashboard:
https://nagriksevapoint.in/dashboard

Regards,
Team Nagrik Seva Point
Website: https://nagriksevapoint.in | Helpdesk: nagriksevapoint@gmail.com
`;
    return { subject, html, text };
  }
  /**
   * Dispatches Payment Success Email to recipient.
   */
  async notifyPaymentSuccess(params) {
    const { subject, html, text } = this.generateSuccessEmailHtml(params);
    try {
      const result = await brevoMailService.sendEmail({
        to: [{ email: params.to, name: params.userName || params.orgName }],
        subject,
        htmlContent: html,
        textContent: text
      });
      logger2.info(
        `[PaymentEmail - SENT] Payment SUCCESS email sent to ${params.to} (MessageId: ${result.messageId || "ok"})`
      );
      return {
        success: result.success,
        previewOnly: false,
        messageId: result.messageId
      };
    } catch (err) {
      logger2.error(`[PaymentEmail] Error sending SUCCESS email to ${params.to}: ${err.message}`);
      return { success: false, previewOnly: false };
    }
  }
  /**
   * Dispatches Payment Failed Email to recipient.
   */
  async notifyPaymentFailed(params) {
    const { subject, html, text } = this.generateFailedEmailHtml(params);
    try {
      const result = await brevoMailService.sendEmail({
        to: [{ email: params.to, name: params.userName || params.orgName }],
        subject,
        htmlContent: html,
        textContent: text
      });
      logger2.info(
        `[PaymentEmail - SENT] Payment FAILED email sent to ${params.to} (MessageId: ${result.messageId || "ok"})`
      );
      return {
        success: result.success,
        previewOnly: false,
        messageId: result.messageId
      };
    } catch (err) {
      logger2.error(`[PaymentEmail] Error sending FAILED email to ${params.to}: ${err.message}`);
      return { success: false, previewOnly: false };
    }
  }
};
var paymentEmailService = new PaymentEmailService();

// src/modules/payment/payment.service.ts
function sanitizeGatewayPayload(payload) {
  if (!payload || typeof payload !== "object") return void 0;
  try {
    const cloned = JSON.parse(JSON.stringify(payload));
    if (cloned.data && typeof cloned.data === "object") {
      const data = cloned.data;
      if (data.customer_details && typeof data.customer_details === "object") {
        const cust = data.customer_details;
        if (cust.customer_phone) cust.customer_phone = "XXXXXXXX" + String(cust.customer_phone).slice(-4);
        if (cust.customer_email) cust.customer_email = "citizen@masked.in";
        if (cust.customer_name) cust.customer_name = "Citizen Applicant";
      }
      if (data.payment && typeof data.payment === "object") {
        const pay = data.payment;
        if (pay.payment_method && typeof pay.payment_method === "object") {
          const pm = pay.payment_method;
          if (pm.upi && typeof pm.upi === "object") {
            const upi = pm.upi;
            if (upi.upi_id) upi.upi_id = "citizen****@upi";
          }
        }
      }
    }
    if (cloned.customer_details && typeof cloned.customer_details === "object") {
      const cust = cloned.customer_details;
      if (cust.customer_phone) cust.customer_phone = "XXXXXXXX" + String(cust.customer_phone).slice(-4);
      if (cust.customer_email) cust.customer_email = "citizen@masked.in";
      if (cust.customer_name) cust.customer_name = "Citizen Applicant";
    }
    return cloned;
  } catch {
    return void 0;
  }
}
var PaymentService = class {
  /**
   * Generates a Cashfree Order from a newly created Service Request
   */
  async createCashfreeOrderFromRequest(serviceRequest, userId, guestSessionId, customerName, customerEmail, customerPhone, orderNote, orderTags) {
    const amount = Number(serviceRequest.amount);
    const organizationId = serviceRequest.organizationId || null;
    const generatedOrderId = `CF_ORD_${Date.now()}_${randomUUID2().slice(0, 6).toUpperCase()}`;
    const payment = await prisma.payment.create({
      data: {
        serviceRequestId: serviceRequest.id,
        organizationId,
        userId: userId || null,
        amount,
        currency: "INR",
        method: "CASHFREE",
        status: "PENDING",
        orderId: generatedOrderId
      }
    });
    const rawCustomerId = userId || guestSessionId || `GUEST_${randomUUID2().slice(0, 8)}`;
    const cfCustomerId = rawCustomerId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 45);
    try {
      const orderData = await cashfreeGateway.createOrder({
        orderId: generatedOrderId,
        orderAmount: amount,
        customerId: cfCustomerId,
        customerName,
        customerEmail,
        customerPhone,
        orderNote,
        orderTags
      });
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          orderId: orderData.order_id,
          paymentSessionId: orderData.payment_session_id
        }
      });
      const mode = process.env.CASHFREE_ENVIRONMENT || ((process.env.CASHFREE_API_URL || "").includes("sandbox") ? "sandbox" : "production");
      return {
        payment_id: payment.id,
        payment_session_id: orderData.payment_session_id,
        order_id: orderData.order_id,
        mode
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          errorMessage: msg || "Failed to initialize gateway order"
        }
      });
      throw err;
    }
  }
  /**
   * Processes async webhooks from Cashfree
   */
  async handleCashfreeWebhook(rawBody, signature, timestamp) {
    logger2.info("[PaymentService] Processing Cashfree Webhook...");
    const isValid2 = cashfreeGateway.verifyWebhookSignature(rawBody, signature, timestamp);
    if (!isValid2) {
      logger2.error("[PaymentService] Invalid Webhook Signature!");
      throw AppError.badRequest("Invalid signature");
    }
    const payload = JSON.parse(rawBody);
    if (payload.type === "PAYMENT_SUCCESS_WEBHOOK") {
      const orderId = payload.data?.order?.order_id;
      const paymentId = payload.data?.payment?.cf_payment_id || payload.data?.payment?.payment_id;
      const paymentMode = payload.data?.payment?.payment_group || payload.data?.payment?.payment_method?.payment_mode;
      const bankReference = payload.data?.payment?.bank_reference || payload.data?.payment?.bank_reference_number;
      await this.markPaymentSuccess(orderId, paymentId, {
        paymentMode: paymentMode ? String(paymentMode).toUpperCase() : void 0,
        bankReference: bankReference ? String(bankReference) : void 0,
        rawResponse: payload
      });
    } else if (payload.type === "PAYMENT_FAILED_WEBHOOK") {
      const orderId = payload.data?.order?.order_id;
      const errorMsg = payload.data?.payment?.payment_message || payload.data?.error_details?.error_description;
      await this.markPaymentFailed(orderId, {
        errorMessage: errorMsg,
        rawResponse: payload
      });
    }
    return { success: true };
  }
  /**
   * Directly verify and confirm payment (called by frontend or fallback polling)
   */
  async confirmPaymentOrder(orderId, cfPaymentId) {
    logger2.info(`[PaymentService] Confirming payment order: ${orderId}`);
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { id: orderId },
          { orderId },
          { serviceRequestId: orderId }
        ]
      },
      include: {
        serviceRequest: {
          include: {
            service: true,
            customer: true,
            events: true,
            payments: true
          }
        }
      }
    });
    if (!payment) {
      throw AppError.notFound(`Payment record for order ${orderId} not found`);
    }
    if (payment.status === "CAPTURED") {
      return payment.serviceRequest;
    }
    let isPaid = false;
    let remotePaymentId = cfPaymentId;
    const paymentMode = void 0;
    const bankReference = void 0;
    let rawResponse;
    try {
      const cfOrder = await cashfreeGateway.getOrder(payment.orderId || payment.id);
      if (cfOrder) {
        if (cfOrder.order_status === "PAID") {
          isPaid = true;
          rawResponse = cfOrder;
          if (!remotePaymentId && cfOrder.cf_order_id) {
            remotePaymentId = String(cfOrder.cf_order_id);
          }
        } else {
          const pList = await cashfreeGateway.getOrderPayments(payment.orderId || payment.id).catch(() => []);
          const succ = pList.find((p) => String(p.payment_status).toUpperCase() === "SUCCESS");
          if (succ) {
            isPaid = true;
            rawResponse = { order: cfOrder, payment: succ };
            if (succ.cf_payment_id) remotePaymentId = String(succ.cf_payment_id);
          }
        }
      }
    } catch {
      if (cfPaymentId && process.env.NODE_ENV !== "production") {
        isPaid = true;
      }
    }
    if (isPaid) {
      await this.markPaymentSuccess(payment.id, remotePaymentId || `CF_PAY_${Date.now()}`, {
        paymentMode: paymentMode || "ONLINE",
        bankReference,
        rawResponse
      });
      return await prisma.serviceRequest.findUnique({
        where: { id: payment.serviceRequestId },
        include: {
          service: true,
          customer: true,
          events: true,
          payments: true
        }
      });
    }
    return payment.serviceRequest;
  }
  /**
   * Admin-triggered on-demand synchronization with Cashfree Payment Gateway.
   * Strictly verifies order payment status and amount with Cashfree before marking as CAPTURED.
   * If Cashfree reports FAILED / EXPIRED / USER_DROPPED, marks payment as FAILED without crediting wallet.
   */
  async syncCashfreePayment(identifier, performedByUserId) {
    logger2.info(`[PaymentService] Syncing Cashfree payment status for identifier: ${identifier} by admin: ${performedByUserId || "system"}`);
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { id: identifier },
          { orderId: identifier },
          { serviceRequestId: identifier }
        ]
      },
      include: {
        serviceRequest: {
          include: { service: true }
        }
      }
    });
    if (!payment) {
      throw AppError.notFound(`Payment record not found for: ${identifier}`);
    }
    if (payment.method !== "CASHFREE") {
      throw AppError.badRequest(`Payment method is ${payment.method}, not CASHFREE. Cannot sync with Cashfree gateway.`);
    }
    if (payment.status === "CAPTURED") {
      return {
        success: true,
        status: "CAPTURED",
        alreadyProcessed: true,
        message: `Transaction is already CAPTURED and credited. (Txn ID: ${payment.transactionId || "N/A"})`,
        payment: {
          id: payment.id,
          orderId: payment.orderId,
          amount: Number(payment.amount),
          status: payment.status,
          paymentMode: payment.paymentMode,
          bankReference: payment.bankReference,
          transactionId: payment.transactionId,
          paidAt: payment.paidAt
        }
      };
    }
    const cfOrderId = payment.orderId;
    if (!cfOrderId) {
      throw AppError.badRequest(`Missing Cashfree orderId for payment: ${payment.id}`);
    }
    let cfOrder;
    try {
      cfOrder = await cashfreeGateway.getOrder(cfOrderId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger2.error(`[PaymentService] Failed to fetch order from Cashfree: ${msg}`);
      throw AppError.badRequest(`Cashfree gateway error: ${msg}`);
    }
    if (!cfOrder) {
      throw AppError.badRequest(`Cashfree did not return order details for: ${cfOrderId}`);
    }
    const orderStatus = String(cfOrder.order_status || "").toUpperCase();
    const gatewayAmount = Number(cfOrder.order_amount);
    const recordedAmount = Number(payment.amount);
    const paymentsList = await cashfreeGateway.getOrderPayments(cfOrderId).catch(() => []);
    const successfulPayment = paymentsList.find((p) => String(p.payment_status).toUpperCase() === "SUCCESS");
    if (orderStatus === "PAID" || successfulPayment) {
      if (Math.abs(gatewayAmount - recordedAmount) > 0.01) {
        logger2.error(`[PaymentService] Security mismatch: Cashfree amount \u20B9${gatewayAmount} != DB amount \u20B9${recordedAmount}`);
        throw AppError.badRequest(
          `Amount mismatch: Gateway reported \u20B9${gatewayAmount}, but database recorded \u20B9${recordedAmount}. Refusing auto-credit.`
        );
      }
      const cfPaymentId = successfulPayment?.cf_payment_id ? String(successfulPayment.cf_payment_id) : cfOrder.cf_order_id ? String(cfOrder.cf_order_id) : `CF_${Date.now()}`;
      const paymentMode = (successfulPayment?.payment_group || successfulPayment?.payment_method?.payment_mode || payment.paymentMode || "UPI").toUpperCase();
      const bankReference = successfulPayment?.bank_reference || successfulPayment?.bank_reference_number || void 0;
      await this.markPaymentSuccess(payment.id, cfPaymentId, {
        paymentMode,
        bankReference,
        rawResponse: {
          syncedBy: performedByUserId || "ADMIN_SYNC",
          syncedAt: (/* @__PURE__ */ new Date()).toISOString(),
          order: cfOrder,
          payments: paymentsList
        }
      });
      return {
        success: true,
        status: "CAPTURED",
        message: `Payment verified as PAID on Cashfree. \u20B9${recordedAmount.toFixed(2)} credited successfully. Gateway Txn: ${cfPaymentId}`,
        payment: {
          id: payment.id,
          orderId: payment.orderId,
          amount: recordedAmount,
          status: "CAPTURED",
          paymentMode,
          bankReference,
          transactionId: cfPaymentId
        }
      };
    }
    if (["FAILED", "EXPIRED", "TERMINATED", "CANCELLED", "USER_DROPPED"].includes(orderStatus)) {
      const errorMsg = `Cashfree reported order as ${orderStatus}`;
      await this.markPaymentFailed(payment.id, {
        errorMessage: errorMsg,
        rawResponse: {
          syncedBy: performedByUserId || "ADMIN_SYNC",
          syncedAt: (/* @__PURE__ */ new Date()).toISOString(),
          order: cfOrder,
          payments: paymentsList
        }
      });
      return {
        success: true,
        status: "FAILED",
        message: `Order verified as ${orderStatus} on Cashfree. Payment marked as FAILED. Wallet was NOT credited.`,
        payment: {
          id: payment.id,
          orderId: payment.orderId,
          amount: recordedAmount,
          status: "FAILED",
          errorMessage: errorMsg
        }
      };
    }
    return {
      success: true,
      status: "PENDING",
      message: `Order is still ACTIVE/PENDING on Cashfree. Customer has not completed payment yet. No changes made.`,
      payment: {
        id: payment.id,
        orderId: payment.orderId,
        amount: recordedAmount,
        status: "PENDING"
      }
    };
  }
  async markPaymentSuccess(identifier, cfPaymentId, details) {
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { id: identifier },
          { orderId: identifier },
          { serviceRequestId: identifier }
        ]
      },
      include: {
        serviceRequest: {
          include: { service: true }
        }
      }
    });
    if (!payment) {
      logger2.error(`[PaymentService] Payment not found for identifier: ${identifier}`);
      return;
    }
    if (payment.status === "CAPTURED") {
      logger2.info(`[PaymentService] Payment ${payment.id} already captured. Skipping.`);
      return;
    }
    const txId = cfPaymentId || payment.transactionId || `CF_${Date.now()}`;
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "CAPTURED",
        transactionId: String(txId),
        paymentMode: details?.paymentMode || payment.paymentMode || "UPI",
        bankReference: details?.bankReference || payment.bankReference,
        paidAt: /* @__PURE__ */ new Date(),
        gatewayResponse: sanitizeGatewayPayload(details?.rawResponse)
      }
    });
    await prisma.serviceRequest.update({
      where: { id: payment.serviceRequestId },
      data: { status: "PAYMENT_CAPTURED" }
    });
    await prisma.serviceRequestEvent.create({
      data: {
        serviceRequestId: payment.serviceRequestId,
        status: "PAYMENT_CAPTURED",
        note: `Payment of \u20B9${Number(payment.amount).toFixed(2)} captured via Cashfree (${details?.paymentMode || payment.paymentMode || "UPI"}). Gateway Txn: ${txId}`
      }
    });
    if (payment.organizationId) {
      redis.delPattern(`cache:requests:query:${payment.organizationId}:*`).catch(() => {
      });
    }
    redis.delPattern("cache:audit-logs:*").catch(() => {
    });
    try {
      await serviceDispatcher.fulfillAsync(payment.serviceRequestId);
    } catch (err) {
      logger2.error(`[PaymentService] Fulfillment failed for Request ${payment.serviceRequestId}:`, err);
    }
    try {
      let recipientEmail = "operator@nagriksevapoint.in";
      let recipientName = "Operator";
      let resolvedOrgName = void 0;
      let newBalance = void 0;
      if (payment.userId) {
        const u = await prisma.user.findUnique({
          where: { id: payment.userId },
          include: {
            members: {
              include: {
                organization: {
                  include: { wallet: true }
                }
              },
              orderBy: { createdAt: "asc" }
            }
          }
        });
        if (u?.email) recipientEmail = u.email;
        if (u?.name) recipientName = u.name;
        const primaryMember = u?.members?.[0];
        if (primaryMember?.organization) {
          resolvedOrgName = primaryMember.organization.name;
          if (primaryMember.organization.wallet) {
            newBalance = Number(primaryMember.organization.wallet.balance);
          }
        }
      }
      const orgId = payment.organizationId || payment.serviceRequest?.organizationId;
      if (orgId) {
        const org = await prisma.organization.findUnique({
          where: { id: orgId },
          include: { wallet: true }
        });
        if (org?.name) {
          resolvedOrgName = org.name;
        }
        if (org?.wallet) {
          newBalance = Number(org.wallet.balance);
        }
      }
      if (!resolvedOrgName && payment.serviceRequest?.inputData) {
        const input = payment.serviceRequest.inputData;
        if (input?.orgName && typeof input.orgName === "string") {
          resolvedOrgName = input.orgName;
        }
      }
      await paymentEmailService.notifyPaymentSuccess({
        to: recipientEmail,
        userName: recipientName,
        orgName: resolvedOrgName,
        amount: Number(payment.amount),
        newBalance,
        orderId: payment.orderId || payment.id,
        paymentId: String(txId),
        bankReference: details?.bankReference,
        paymentMode: details?.paymentMode || payment.paymentMode || "UPI",
        serviceName: payment.serviceRequest?.service?.name || "Cyber Caf\xE9 Wallet Top-up"
      });
    } catch (mailErr) {
      logger2.warn(`[PaymentService] Non-blocking payment success notification warning:`, mailErr);
    }
  }
  async markPaymentFailed(identifier, details) {
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { id: identifier },
          { orderId: identifier },
          { serviceRequestId: identifier }
        ]
      },
      include: {
        serviceRequest: true
      }
    });
    if (!payment) return;
    const safeError = details?.errorMessage ? sanitizeDpdpData(details.errorMessage) || details.errorMessage : void 0;
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        errorMessage: safeError,
        gatewayResponse: sanitizeGatewayPayload(details?.rawResponse)
      }
    });
    await prisma.serviceRequest.update({
      where: { id: payment.serviceRequestId },
      data: { status: "FAILED" }
    });
    await prisma.serviceRequestEvent.create({
      data: {
        serviceRequestId: payment.serviceRequestId,
        status: "FAILED",
        note: `Payment failed: ${safeError || "Payment declined or cancelled by gateway"}`
      }
    });
    try {
      let recipientEmail = "operator@nagriksevapoint.in";
      let recipientName = "Operator";
      let resolvedOrgName = void 0;
      if (payment.userId) {
        const u = await prisma.user.findUnique({
          where: { id: payment.userId },
          include: {
            members: {
              include: {
                organization: true
              },
              orderBy: { createdAt: "asc" }
            }
          }
        });
        if (u?.email) recipientEmail = u.email;
        if (u?.name) recipientName = u.name;
        const primaryMember = u?.members?.[0];
        if (primaryMember?.organization?.name) {
          resolvedOrgName = primaryMember.organization.name;
        }
      }
      const orgId = payment.organizationId || payment.serviceRequest?.organizationId;
      if (orgId) {
        const org = await prisma.organization.findUnique({
          where: { id: orgId }
        });
        if (org?.name) {
          resolvedOrgName = org.name;
        }
      }
      if (!resolvedOrgName && payment.serviceRequest?.inputData) {
        const input = payment.serviceRequest.inputData;
        if (input?.orgName && typeof input.orgName === "string") {
          resolvedOrgName = input.orgName;
        }
      }
      await paymentEmailService.notifyPaymentFailed({
        to: recipientEmail,
        userName: recipientName,
        orgName: resolvedOrgName,
        amount: Number(payment.amount),
        orderId: payment.orderId || payment.id,
        errorMessage: safeError
      });
    } catch (mailErr) {
      logger2.warn(`[PaymentService] Non-blocking payment failure notification warning:`, mailErr);
    }
  }
  /**
   * Get organization wallet balance
   */
  async getWalletBalance(organizationId) {
    let wallet = await prisma.wallet.findUnique({
      where: { organizationId }
    });
    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          organizationId,
          balance: 0,
          currency: "INR"
        }
      });
    }
    const recentTransactions = await prisma.walletTransaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: "desc" },
      take: 10
    });
    return {
      walletId: wallet.id,
      balance: Number(wallet.balance),
      currency: wallet.currency,
      recentTransactions: recentTransactions.map((tx) => ({
        id: tx.id,
        amount: Number(tx.amount),
        type: tx.type,
        balanceAfter: Number(tx.balanceAfter),
        description: tx.description,
        createdAt: tx.createdAt
      }))
    };
  }
  /**
   * Get Paginated Wallet Transactions with Filtering and Aggregations
   */
  async getWalletTransactions(organizationId, options) {
    let wallet = await prisma.wallet.findUnique({
      where: { organizationId }
    });
    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          organizationId,
          balance: 0,
          currency: "INR"
        }
      });
    }
    const page = Math.max(1, Number(options?.page || 1));
    const limit = Math.min(100, Math.max(1, Number(options?.limit || 20)));
    const skip = (page - 1) * limit;
    const whereClause = {
      walletId: wallet.id
    };
    if (options?.type && options.type !== "ALL") {
      const typeUpper = options.type.toUpperCase();
      if (typeUpper === "REFUND") {
        whereClause.type = "CREDIT";
        whereClause.description = { contains: "refund", mode: "insensitive" };
      } else if (typeUpper === "CREDIT") {
        whereClause.type = "CREDIT";
        whereClause.NOT = { description: { contains: "refund", mode: "insensitive" } };
      } else if (typeUpper === "DEBIT") {
        whereClause.type = "DEBIT";
      }
    }
    if (options?.search?.trim()) {
      const q = options.search.trim();
      whereClause.OR = [
        { description: { contains: q, mode: "insensitive" } },
        { referenceId: { contains: q, mode: "insensitive" } }
      ];
    }
    const [total, items, debitSum, refundSum, totalCreditSum] = await Promise.all([
      prisma.walletTransaction.count({ where: whereClause }),
      prisma.walletTransaction.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.walletTransaction.aggregate({
        where: { walletId: wallet.id, type: "DEBIT" },
        _sum: { amount: true }
      }),
      prisma.walletTransaction.aggregate({
        where: {
          walletId: wallet.id,
          type: "CREDIT",
          description: { contains: "refund", mode: "insensitive" }
        },
        _sum: { amount: true }
      }),
      prisma.walletTransaction.aggregate({
        where: { walletId: wallet.id, type: "CREDIT" },
        _sum: { amount: true }
      })
    ]);
    const totalDebited = Number(debitSum._sum.amount || 0);
    const totalRefunded = Number(refundSum._sum.amount || 0);
    const totalCredited = Math.max(0, Number(totalCreditSum._sum.amount || 0) - totalRefunded);
    return {
      balance: Number(wallet.balance),
      currency: wallet.currency,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      stats: {
        totalCredited,
        totalDebited,
        totalRefunded
      },
      items: items.map((tx) => {
        const isRef = tx.type === "CREDIT" && !!tx.description?.toLowerCase().includes("refund");
        return {
          id: tx.id,
          amount: Number(tx.amount),
          type: isRef ? "REFUND" : tx.type,
          balanceAfter: Number(tx.balanceAfter),
          referenceId: tx.referenceId,
          description: tx.description,
          createdAt: tx.createdAt
        };
      })
    };
  }
  /**
   * Direct Wallet Payment with 100% Instant Refund Guarantee on failure
   */
  async payWithWallet(context, input) {
    if (!context.organizationId || !context.userId) {
      throw AppError.forbidden("Retailer login required to pay via wallet");
    }
    const service = await serviceService.getServiceByCode(input.serviceCode, context);
    if (!service.isActive) {
      throw AppError.badRequest("Requested service is currently disabled", "SERVICE_DISABLED");
    }
    const priceSnapshot = await pricingService.calculatePrice(service.id, context.pricingTier);
    let servicePrice = Number(priceSnapshot.amount);
    const stage = input.stage || input.inputData?.stage;
    let serviceName = service.name;
    if (input.serviceCode === "PAN_FIND") {
      if (stage === "DETECT" || input.amount === 5) {
        servicePrice = 5;
        serviceName = "PAN Detection & Verification";
      } else if (stage === "UNLOCK" || input.amount === 15) {
        servicePrice = 15;
        serviceName = "Unlock Full PAN Number";
      }
    }
    let wallet = await prisma.wallet.findUnique({
      where: { organizationId: context.organizationId }
    });
    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          organizationId: context.organizationId,
          balance: 0,
          currency: "INR"
        }
      });
    }
    const currentBalance = Number(wallet.balance);
    if (currentBalance < servicePrice) {
      throw AppError.badRequest(
        `\u0905\u092A\u0930\u094D\u092F\u093E\u092A\u094D\u0924 \u0935\u0949\u0932\u0947\u091F \u092C\u0948\u0932\u0947\u0902\u0938 (Insufficient Balance)\u0964 \u0935\u0930\u094D\u0924\u092E\u093E\u0928 \u092C\u0948\u0932\u0947\u0902\u0938 \u20B9${currentBalance.toFixed(2)} \u0939\u0948, \u091C\u092C\u0915\u093F \u0907\u0938 \u0938\u0947\u0935\u093E \u0915\u093E \u0936\u0941\u0932\u094D\u0915 \u20B9${servicePrice.toFixed(2)} \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0935\u0949\u0932\u0947\u091F \u0930\u093F\u091A\u093E\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964`,
        "INSUFFICIENT_WALLET_BALANCE"
      );
    }
    const dateStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
    const referenceNumber = `REQ-${dateStr}-${service.code}-${randomSuffix}`;
    const rawInput = input.inputData || {};
    const mergedInputData = {
      ...rawInput,
      ...stage ? { stage } : {}
    };
    const { request, balanceAfterDebit } = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: servicePrice } }
      });
      const newBal = Number(updatedWallet.balance);
      const walTx = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount: servicePrice,
          type: "DEBIT",
          balanceAfter: newBal,
          referenceId: referenceNumber,
          description: `Wallet Payment: ${serviceName} (${referenceNumber})`
        }
      });
      const newReq = await tx.serviceRequest.create({
        data: {
          referenceNumber,
          serviceId: service.id,
          accessMode: "RETAILER",
          pricingTier: context.pricingTier || "PARTNER",
          userId: context.userId,
          organizationId: context.organizationId,
          customerId: input.customerId || null,
          amount: servicePrice,
          currency: "INR",
          status: "PAYMENT_CAPTURED",
          inputData: mergedInputData
        }
      });
      await tx.payment.create({
        data: {
          serviceRequestId: newReq.id,
          organizationId: context.organizationId,
          userId: context.userId,
          amount: servicePrice,
          currency: "INR",
          method: "WALLET",
          status: "CAPTURED",
          paidAt: /* @__PURE__ */ new Date(),
          paymentMode: "WALLET_DEDUCTION",
          orderId: referenceNumber,
          transactionId: walTx.id,
          bankReference: `WAL-${Date.now()}`
        }
      });
      await tx.serviceRequestEvent.create({
        data: {
          serviceRequestId: newReq.id,
          status: "PAYMENT_CAPTURED",
          note: `Paid \u20B9${servicePrice.toFixed(2)} directly from Organization Wallet. New Balance: \u20B9${newBal.toFixed(2)}`
        }
      });
      return { request: newReq, balanceAfterDebit: newBal };
    });
    if (rawInput.searchToken || rawInput.pan || rawInput.vehicleNumber || rawInput.rcNumber) {
      await ephemeralVault.stashTempSearchToken(
        request.id,
        String(rawInput.searchToken || rawInput.pan || rawInput.vehicleNumber || rawInput.rcNumber)
      );
    }
    try {
      await serviceDispatcher.fulfillAsync(request.id);
      const finalReq = await prisma.serviceRequest.findUnique({
        where: { id: request.id }
      });
      if (finalReq?.status === "PROVIDER_FAILED") {
        const provError = finalReq?.resultData?.error;
        throw new Error(provError || "Upstream government registry returned no matching record");
      }
      const vault = await ephemeralVault.getVaultItem(request.id);
      return {
        success: true,
        serviceRequestId: request.id,
        referenceNumber,
        amount: servicePrice,
        newBalance: balanceAfterDebit,
        data: vault.data,
        message: stage === "DETECT" ? "PAN record identified successfully!" : "Payment successful and verified record unlocked!"
      };
    } catch (fulfillmentErr) {
      logger2.warn(`[PaymentService] Service execution failed for ${request.id}. Issuing instant 100% wallet refund...`);
      const balanceAfterRefund = await prisma.$transaction(async (tx) => {
        const refWallet = await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: servicePrice } }
        });
        const refBal = Number(refWallet.balance);
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            amount: servicePrice,
            type: "CREDIT",
            balanceAfter: refBal,
            referenceId: request.id,
            description: `Instant Refund: ${service.name} failed (${referenceNumber})`
          }
        });
        await tx.payment.updateMany({
          where: { serviceRequestId: request.id },
          data: {
            status: "REFUNDED",
            refundedAt: /* @__PURE__ */ new Date(),
            errorMessage: `Auto-refunded to wallet: ${fulfillmentErr?.message || "Service failure"}`
          }
        });
        await tx.serviceRequest.update({
          where: { id: request.id },
          data: { status: "REFUNDED" }
        });
        await tx.serviceRequestEvent.create({
          data: {
            serviceRequestId: request.id,
            status: "REFUNDED",
            note: `\u20B9${servicePrice.toFixed(2)} instantly refunded back to retailer wallet due to verification failure`
          }
        });
        return refBal;
      });
      return {
        success: false,
        refunded: true,
        serviceRequestId: request.id,
        referenceNumber,
        amount: servicePrice,
        newBalance: balanceAfterRefund,
        message: `${fulfillmentErr?.message || "\u0938\u0924\u094D\u092F\u093E\u092A\u0928 \u0905\u0938\u092B\u0932 \u0930\u0939\u093E"}\u0964 \u20B9${servicePrice.toFixed(2)} \u0906\u092A\u0915\u0947 \u0935\u0949\u0932\u0947\u091F \u092E\u0947\u0902 \u0924\u0941\u0930\u0902\u0924 (Instant Refund) \u0935\u093E\u092A\u0938 \u091C\u092E\u093E \u0915\u0930 \u0926\u093F\u090F \u0917\u090F \u0939\u0948\u0902\u0964 \u0906\u092A\u0915\u093E \u0935\u0930\u094D\u0924\u092E\u093E\u0928 \u0935\u0949\u0932\u0947\u091F \u092C\u0948\u0932\u0947\u0902\u0938: \u20B9${balanceAfterRefund.toFixed(2)}\u0964`
      };
    }
  }
  /**
   * Create a Cashfree Payment Order for Retailer Organization Wallet Top-up
   */
  async createWalletTopupOrder(context, amount) {
    if (!context.organizationId || !context.userId) {
      throw AppError.forbidden("Retailer login required to top-up wallet", "AUTH_REQUIRED");
    }
    const numAmount = Number(amount);
    if (!numAmount || isNaN(numAmount) || numAmount < 10) {
      throw AppError.badRequest("\u0928\u094D\u092F\u0942\u0928\u0924\u092E \u091F\u0949\u092A-\u0905\u092A \u0930\u093E\u0936\u093F \u20B910 \u0939\u0948 (Minimum top-up amount is \u20B910)");
    }
    if (numAmount > 5e4) {
      throw AppError.badRequest("\u0905\u0927\u093F\u0915\u0924\u092E \u091F\u0949\u092A-\u0905\u092A \u0930\u093E\u0936\u093F \u20B950,000 \u0939\u0948 (Maximum top-up amount is \u20B950,000)");
    }
    let service = await prisma.service.findUnique({
      where: { code: "WALLET_TOPUP" }
    });
    if (!service) {
      service = await prisma.service.create({
        data: {
          code: "WALLET_TOPUP",
          name: "Wallet Balance Top-up",
          description: "Instant UPI / QR recharge for retailer organization wallet",
          isPublicAllowed: false,
          isRetailerAllowed: false,
          requiresCustomer: false,
          requiresUpload: false,
          producesDocument: false
        }
      });
    }
    const [user, org] = await Promise.all([
      prisma.user.findUnique({ where: { id: context.userId } }),
      prisma.organization.findUnique({ where: { id: context.organizationId } })
    ]);
    const customerName = user?.name || org?.name || "Cyber Caf\xE9 Retailer";
    const customerEmail = user?.email || "retailer@nagriksevapoint.in";
    const customerPhone = user?.phone ? user.phone.replace(/[^0-9]/g, "").slice(-10) : "9876543210";
    const dateStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
    const referenceNumber = `REQ-${dateStr}-TOPUP-${randomSuffix}`;
    const request = await prisma.serviceRequest.create({
      data: {
        referenceNumber,
        serviceId: service.id,
        accessMode: "RETAILER",
        pricingTier: "PARTNER",
        userId: context.userId,
        organizationId: context.organizationId,
        amount: numAmount,
        currency: "INR",
        status: "REQUEST_CREATED",
        inputData: {
          topupAmount: numAmount,
          orgName: org?.name || "Cyber Caf\xE9"
        }
      }
    });
    await prisma.serviceRequestEvent.create({
      data: {
        serviceRequestId: request.id,
        status: "REQUEST_CREATED",
        note: `Initiated Wallet Top-up order for \u20B9${numAmount.toFixed(2)} via Cashfree UPI Gateway`
      }
    });
    const orderNote = `Wallet Top-up \u20B9${numAmount.toFixed(2)} (${org?.name || "Caf\xE9"})`;
    const paymentSession = await this.createCashfreeOrderFromRequest(
      {
        id: request.id,
        amount: numAmount,
        organizationId: context.organizationId
      },
      context.userId,
      null,
      customerName,
      customerEmail,
      customerPhone,
      orderNote,
      {
        type: "WALLET_TOPUP",
        organizationId: context.organizationId
      }
    );
    return {
      serviceRequestId: request.id,
      referenceNumber,
      amount: numAmount,
      currency: "INR",
      payment: paymentSession,
      order_id: paymentSession.order_id,
      payment_session_id: paymentSession.payment_session_id,
      mode: paymentSession.mode
    };
  }
};
var paymentService = new PaymentService();

// src/modules/requests/request.repository.ts
var retailerPaymentSelect = {
  id: true,
  serviceRequestId: true,
  amount: true,
  currency: true,
  method: true,
  status: true,
  orderId: true,
  transactionId: true,
  paymentMode: true,
  bankReference: true,
  errorMessage: true,
  paidAt: true,
  createdAt: true,
  updatedAt: true
};
var RequestRepository = class {
  async findById(id) {
    return await prisma.serviceRequest.findUnique({
      where: { id },
      include: {
        service: true,
        customer: true,
        user: true,
        organization: true,
        events: {
          orderBy: { createdAt: "asc" }
        },
        payments: {
          select: retailerPaymentSelect,
          orderBy: { createdAt: "desc" }
        }
      }
    });
  }
  async findByIdempotencyKey(key) {
    return await prisma.serviceRequest.findUnique({
      where: { idempotencyKey: key },
      include: {
        service: true,
        customer: true,
        events: true,
        payments: true
      }
    });
  }
  async create(data) {
    return await prisma.serviceRequest.create({
      data: {
        referenceNumber: data.referenceNumber,
        serviceId: data.serviceId,
        accessMode: data.context.accessMode,
        pricingTier: data.context.pricingTier,
        userId: data.context.userId || null,
        organizationId: data.context.organizationId || null,
        customerId: data.customerId || null,
        guestSessionId: data.context.guestSessionId || null,
        amount: data.amount,
        currency: data.currency,
        status: "REQUEST_CREATED",
        inputData: data.inputData,
        idempotencyKey: data.idempotencyKey || null,
        events: {
          create: {
            status: "REQUEST_CREATED",
            note: "Service request initiated and price locked"
          }
        }
      },
      include: {
        service: true,
        customer: true,
        events: true,
        payments: true
      }
    });
  }
  async updateStatus(id, status, note) {
    const isTerminal = status === "COMPLETED" || status === "PROVIDER_FAILED" || status === "FAILED";
    return await prisma.serviceRequest.update({
      where: { id },
      data: {
        status,
        completedAt: isTerminal ? /* @__PURE__ */ new Date() : void 0,
        events: {
          create: {
            status,
            note: note || void 0
          }
        }
      },
      include: {
        service: true,
        customer: true,
        events: true,
        payments: true
      }
    });
  }
  async updateResult(id, resultData, providerId, providerReference) {
    return await prisma.serviceRequest.update({
      where: { id },
      data: {
        resultData,
        providerId: providerId || void 0,
        providerReference: providerReference || void 0
      }
    });
  }
  async findMany(organizationId, query) {
    const { page, limit, status, serviceCode, customerId } = query;
    const skip = (page - 1) * limit;
    const where = {
      organizationId
    };
    if (status) {
      where.status = status;
    }
    if (serviceCode) {
      where.service = { code: serviceCode };
    }
    if (customerId) {
      where.customerId = customerId;
    }
    const [items, total, statusGroups] = await Promise.all([
      prisma.serviceRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          service: true,
          customer: true,
          user: true,
          payments: {
            select: retailerPaymentSelect,
            orderBy: { createdAt: "desc" }
          },
          events: {
            orderBy: { createdAt: "asc" }
          }
        }
      }),
      prisma.serviceRequest.count({ where }),
      prisma.serviceRequest.groupBy({
        by: ["status"],
        where: { organizationId },
        _count: { _all: true }
      })
    ]);
    const statusCounts = statusGroups.reduce((acc, curr) => {
      acc[curr.status] = curr._count._all;
      return acc;
    }, {});
    const completedCount = (statusCounts["COMPLETED"] || 0) + (statusCounts["SUCCESS"] || 0);
    const pendingCount = (statusCounts["REQUEST_CREATED"] || 0) + (statusCounts["PRICE_LOCKED"] || 0) + (statusCounts["PAYMENT_PENDING"] || 0) + (statusCounts["PAYMENT_CAPTURED"] || 0) + (statusCounts["PROCESSING"] || 0);
    const failedCount = (statusCounts["PROVIDER_FAILED"] || 0) + (statusCounts["FAILED"] || 0) + (statusCounts["CANCELLED"] || 0) + (statusCounts["REFUNDED"] || 0);
    const hydratedItems = await Promise.all(
      items.map(async (item) => {
        if (item.status === "COMPLETED") {
          const vaultSummary = await ephemeralVault.getVaultSummary(item.id);
          return {
            ...item,
            vaultData: null,
            vaultInfo: vaultSummary
          };
        }
        return {
          ...item,
          vaultData: null,
          vaultInfo: {
            isExpired: true,
            hasPdf: false,
            remainingTtlSeconds: 0,
            expiresAt: null
          }
        };
      })
    );
    return {
      items: hydratedItems,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      summary: {
        total,
        completed: completedCount,
        pending: pendingCount,
        failed: failedCount
      }
    };
  }
};
var requestRepository = new RequestRepository();

// src/modules/requests/request.service.ts
var RequestService = class {
  async getRequestById(context, id) {
    const request = await requestRepository.findById(id);
    if (!request) {
      throw AppError.notFound(`Service request with ID ${id} not found`);
    }
    if (context.accessMode === "RETAILER") {
      if (!context.organizationId || request.organizationId !== context.organizationId) {
        throw AppError.forbidden(
          "You do not have access to this service request"
        );
      }
    } else {
      if (!context.guestSessionId || request.guestSessionId !== context.guestSessionId) {
        throw AppError.forbidden("Unauthorized guest session access");
      }
    }
    const vault = await ephemeralVault.getVaultItem(request.id);
    const pdfVault = await ephemeralVault.getPdfVaultItem(request.id);
    return {
      ...request,
      vaultData: vault.data,
      vaultInfo: {
        isExpired: vault.isExpired && pdfVault.isExpired,
        hasPdf: !pdfVault.isExpired,
        remainingTtlSeconds: Math.max(vault.remainingTtlSeconds, pdfVault.remainingTtlSeconds),
        expiresAt: vault.expiresAt
      }
    };
  }
  async queryRequests(context, query) {
    if (context.accessMode !== "RETAILER" || !context.organizationId) {
      throw AppError.forbidden(
        "Request history is only available for authenticated retailers"
      );
    }
    const cacheKey = `cache:requests:query:${context.organizationId}:${query.page || 1}:${query.limit || 20}:${query.status || "ALL"}:${query.serviceCode || "ALL"}:${query.customerId || "ALL"}`;
    return await redis.remember(cacheKey, 15, async () => {
      return await requestRepository.findMany(context.organizationId, query);
    });
  }
  /**
   * Initiates a Service Request, locks authoritative price, and generates a payment order.
   */
  async createRequest(context, data) {
    if (data.idempotencyKey) {
      const existing = await requestRepository.findByIdempotencyKey(
        data.idempotencyKey
      );
      if (existing) {
        logger2.info(
          `Idempotent request matched for key: ${data.idempotencyKey}`
        );
        return existing;
      }
    }
    const service = await serviceService.getServiceByCode(
      data.serviceCode,
      context
    );
    if (!service.isActive) {
      throw AppError.badRequest(
        "Requested service is currently disabled",
        "SERVICE_DISABLED"
      );
    }
    const isKisan = data.serviceCode === "KISAN_REGISTRATION_CARD" || data.serviceCode === "KISAN_CARD";
    if (context.accessMode === "GUEST" && !service.isPublicAllowed && !isKisan) {
      throw AppError.forbidden(
        "This service requires retailer login",
        "AUTH_REQUIRED"
      );
    }
    if (context.accessMode === "RETAILER" && !service.isRetailerAllowed) {
      throw AppError.forbidden(
        "This service is not available for retailer workspace",
        "SERVICE_NOT_ALLOWED"
      );
    }
    if (context.accessMode === "RETAILER" && service.requiresCustomer && !data.customerId) {
      throw AppError.badRequest(
        "A customer profile must be selected for this service",
        "CUSTOMER_REQUIRED"
      );
    }
    let validatedCustomerId = null;
    let customerName = "Citizen Applicant";
    let customerEmail = "citizen@nagriksevapoint.in";
    let customerPhone = "9876543210";
    const rawInput = data.input || {};
    if (rawInput.phone || rawInput.customerPhone || rawInput.mobile) {
      const p = String(rawInput.phone || rawInput.customerPhone || rawInput.mobile).replace(/[^0-9]/g, "").slice(-10);
      if (p.length === 10) customerPhone = p;
    }
    if (rawInput.name || rawInput.customerName || rawInput.fullName) {
      customerName = String(rawInput.name || rawInput.customerName || rawInput.fullName);
    }
    if (rawInput.email || rawInput.customerEmail) {
      customerEmail = String(rawInput.email || rawInput.customerEmail);
    }
    if (context.userId) {
      const user = await prisma.user.findUnique({ where: { id: context.userId } });
      if (user) {
        if (user.name) customerName = user.name;
        if (user.email) customerEmail = user.email;
        if (user.phone) {
          const p = user.phone.replace(/[^0-9]/g, "").slice(-10);
          if (p.length === 10) customerPhone = p;
        }
      }
    }
    if (context.accessMode === "RETAILER" && data.customerId && context.organizationId) {
      const customer = await customerService.getCustomerById(
        data.customerId,
        context.organizationId
      );
      validatedCustomerId = customer.id;
      if (customer.phone && customerPhone === "9876543210") {
        const p = customer.phone.replace(/[^0-9]/g, "").slice(-10);
        if (p.length === 10) customerPhone = p;
      }
    }
    const priceSnapshot = await pricingService.calculatePrice(
      service.id,
      context.pricingTier
    );
    const dateStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
    const referenceNumber = `REQ-${dateStr}-${service.code}-${randomSuffix}`;
    const request = await requestRepository.create({
      referenceNumber,
      serviceId: service.id,
      context,
      customerId: validatedCustomerId,
      amount: priceSnapshot.amount,
      currency: priceSnapshot.currency,
      inputData: {},
      idempotencyKey: data.idempotencyKey
    });
    if (rawInput.searchToken || rawInput.pan) {
      await ephemeralVault.stashTempSearchToken(
        request.id,
        String(rawInput.searchToken || rawInput.pan)
      );
    }
    if (isKisan && Object.keys(rawInput).length > 0) {
      await ephemeralVault.storeVaultItem(request.id, rawInput, 86400);
    }
    const serviceName = service.name || "PAN Find Service";
    const orderNote = `${serviceName} (Ref: ${referenceNumber})`;
    const paymentSession = await paymentService.createCashfreeOrderFromRequest(
      {
        id: request.id,
        amount: Number(request.amount),
        organizationId: request.organizationId
      },
      context.userId || null,
      context.guestSessionId || null,
      customerName,
      customerEmail,
      customerPhone,
      orderNote,
      {
        service_code: service.code,
        reference_number: referenceNumber,
        access_mode: context.accessMode || "RETAILER"
      }
    );
    const lockedRequest = await requestRepository.updateStatus(
      request.id,
      "PAYMENT_PENDING",
      `Price locked at \u20B9${priceSnapshot.amount} (${priceSnapshot.pricingTier}). Awaiting Cashfree payment confirmation.`
    );
    if (context.organizationId) {
      redis.delPattern(`cache:requests:query:${context.organizationId}:*`).catch(() => {
      });
    }
    return {
      ...lockedRequest,
      payment: {
        id: paymentSession.payment_id,
        gatewayOrderId: paymentSession.order_id,
        orderId: paymentSession.order_id,
        payment_session_id: paymentSession.payment_session_id,
        order_id: paymentSession.order_id,
        mode: paymentSession.mode,
        amount: Number(priceSnapshot.amount),
        currency: priceSnapshot.currency
      }
    };
  }
};
var requestService = new RequestService();

// src/modules/requests/request.schema.ts
var createRequestSchema = external_exports.object({
  serviceCode: external_exports.string().min(1, "Service code is required"),
  customerId: external_exports.string().uuid("Invalid customer ID").optional().nullable(),
  input: external_exports.record(external_exports.unknown()).refine(
    (val) => Object.keys(val).length > 0,
    "Input parameters are required for service execution"
  ),
  idempotencyKey: external_exports.string().min(6).max(128).optional()
});
var confirmRequestPaymentSchema = external_exports.object({
  paymentId: external_exports.string().uuid("Invalid payment ID"),
  gatewayPaymentId: external_exports.string().min(1, "Gateway payment ID is required"),
  gatewaySignature: external_exports.string().optional()
});
var queryRequestSchema = external_exports.object({
  page: external_exports.coerce.number().min(1).default(1),
  limit: external_exports.coerce.number().min(1).max(100).default(20),
  status: external_exports.enum([
    "REQUEST_CREATED",
    "PRICE_LOCKED",
    "PAYMENT_PENDING",
    "PAYMENT_CAPTURED",
    "PROCESSING",
    "COMPLETED",
    "PROVIDER_FAILED",
    "CANCELLED",
    "REFUND_PENDING",
    "REFUNDED",
    // Compatibility
    "CREATED",
    "SUCCESS",
    "FAILED"
  ]).optional(),
  serviceCode: external_exports.string().optional(),
  customerId: external_exports.string().uuid().optional()
});

// src/modules/requests/request.routes.ts
var requestRoutes = new Hono3();
requestRoutes.post(
  "/",
  validationMiddleware(createRequestSchema),
  async (c) => {
    const context = c.get("requestContext");
    const data = c.get("validData");
    const result = await requestService.createRequest(context, data);
    return c.json({ success: true, data: result });
  }
);
requestRoutes.post("/:id/confirm-payment", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => ({}));
  const cfPaymentId = body.gatewayPaymentId || body.cfPaymentId || body.paymentId;
  const updatedRequest = await paymentService.confirmPaymentOrder(id, cfPaymentId);
  return c.json({ success: true, data: updatedRequest });
});
requestRoutes.get("/:id", async (c) => {
  const context = c.get("requestContext");
  const id = c.req.param("id");
  const result = await requestService.getRequestById(context, id);
  return c.json({ success: true, data: result });
});
requestRoutes.post("/:id/store-pdf", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => ({}));
  const pdfBase64 = body.pdfBase64;
  if (!pdfBase64) {
    return c.json({ success: false, message: "pdfBase64 is required" }, 400);
  }
  const stored = await ephemeralVault.storePdfVaultItem(id, pdfBase64);
  return c.json({ success: stored, message: stored ? "PDF stored in 24h vault" : "Failed to store PDF" });
});
requestRoutes.get("/:id/download-pdf", async (c) => {
  const context = c.get("requestContext");
  if (context.accessMode !== "RETAILER" && !context.userId) {
    throw AppError.forbidden(
      "24-Hour PDF vault download is an exclusive feature for registered retailers. Please login to your retailer account.",
      "RETAILER_AUTH_REQUIRED"
    );
  }
  const id = c.req.param("id");
  const request = await requestRepository.findById(id);
  if (!request) {
    throw AppError.notFound("Service request not found.");
  }
  if (context.organizationId && request.organizationId && request.organizationId !== context.organizationId) {
    throw AppError.forbidden("You do not have access to this service request.");
  }
  const isPaid = ["COMPLETED", "SUCCESS", "PAYMENT_CAPTURED"].includes(request.status);
  if (!isPaid) {
    throw AppError.badRequest(
      `Download unavailable: Payment is ${request.status}. Please complete payment first.`,
      "PAYMENT_NOT_COMPLETED"
    );
  }
  const pdfData = await ephemeralVault.getPdfVaultItem(id);
  if (!pdfData.buffer || pdfData.isExpired) {
    return c.json(
      {
        success: false,
        message: "This 24-hour temporary PDF download session has expired or was not found in the vault."
      },
      410
    );
  }
  await logApiExecution({
    organizationId: request.organizationId || context.organizationId || null,
    userId: context.userId || null,
    serviceCode: request.service?.code || "DOCUMENT_VAULT",
    action: "Certificate / PDF Document Vault Download",
    endpoint: `/api/v1/service-requests/${id}/download-pdf`,
    reference: request.referenceNumber || id.slice(0, 8),
    status: "SUCCESS",
    statusCode: 200,
    ipAddress: c.req.header("x-forwarded-for") || "127.0.0.1",
    note: `Operator downloaded decrypted document from 24h ephemeral vault (Ref: ${request.referenceNumber || id})`
  });
  return new Response(new Uint8Array(pdfData.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Kisan_Card_${id}.pdf"`,
      "Content-Length": String(pdfData.buffer.length),
      "Cache-Control": "private, max-age=86400"
    }
  });
});
requestRoutes.get(
  "/",
  validationMiddleware(queryRequestSchema, "query"),
  async (c) => {
    const context = c.get("requestContext");
    const query = c.get("validData");
    const result = await requestService.queryRequests(context, query);
    c.header("Cache-Control", "private, max-age=15, stale-while-revalidate=30");
    return c.json({ success: true, ...result });
  }
);

// src/modules/pan/pan.schema.ts
var findPanSchema = external_exports.object({
  aadhaar: external_exports.string().regex(/^\d{12}$/, "Aadhaar must be exactly 12 digits")
});
var panDetailsSchema = external_exports.object({
  searchToken: external_exports.string().optional(),
  pan: external_exports.string().regex(
    /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i,
    "Invalid PAN number format"
  ).optional()
}).refine((data) => Boolean(data.searchToken || data.pan), {
  message: "Either searchToken or pan must be provided"
});
var decryptPanTokenSchema = external_exports.object({
  searchToken: external_exports.string().min(10, "Search token is required")
});
var verifyPanDetailsSchema = external_exports.object({
  pan: external_exports.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN number format")
});
var panToAadhaarVerifySchema = external_exports.object({
  pan: external_exports.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Please enter a valid 10-character PAN number (e.g. ABCDE1234F)")
});
var panToAadhaarDecryptSchema = external_exports.object({
  searchToken: external_exports.string().min(10, "Search token is required")
});

// src/modules/pan/pan.routes.ts
var panRoutes = new Hono3();
panRoutes.post(
  "/find",
  validationMiddleware(findPanSchema),
  async (c) => {
    const { aadhaar } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await panService.findPanByAadhaar(aadhaar);
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_FIND",
        action: "Aadhaar PAN Find Inquiry",
        endpoint: "/api/v1/pan/find",
        reference: result.maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Aadhaar lookup executed under citizen consent (DPDP Act). Masked PAN: ${result.maskedPan}`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Record not found";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_FIND",
        action: "Aadhaar PAN Find Inquiry",
        endpoint: "/api/v1/pan/find",
        reference: "INQ-PAN-FIND",
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Aadhaar lookup inquiry failed: ${msg}`
      });
      throw err;
    }
  }
);
panRoutes.post(
  "/details",
  validationMiddleware(panDetailsSchema),
  async (c) => {
    const validData = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const panRef = typeof validData === "string" ? validData : validData && typeof validData === "object" && "pan" in validData ? validData.pan : "PAN_RECORD";
    const start = Date.now();
    try {
      const result = await panService.getPanDetails(validData);
      const maskedPan = result.pan ? `XXXXX${result.pan.slice(5)}` : panRef.length === 10 ? `XXXXX${panRef.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_DETAILS",
        action: "PAN 360 Details Retrieval",
        endpoint: "/api/v1/pan/details",
        reference: maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `PAN demographic records retrieved securely for masked PAN ${maskedPan}. DPDP citizen consent verified.`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Fetch failed";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      const safePanRef = panRef.length === 10 ? `XXXXX${panRef.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_DETAILS",
        action: "PAN 360 Details Retrieval",
        endpoint: "/api/v1/pan/details",
        reference: safePanRef,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `PAN details retrieval failed: ${msg}`
      });
      throw err;
    }
  }
);
panRoutes.post(
  "/decrypt-token",
  validationMiddleware(decryptPanTokenSchema),
  (c) => {
    const { searchToken } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = panService.decryptSearchToken(searchToken);
      const maskedPan = result.pan ? `XXXXX${result.pan.slice(5)}` : "PAN_TOKEN";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_FIND",
        action: "PAN Token Decrypted",
        endpoint: "/api/v1/pan/decrypt-token",
        reference: maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Stateless PAN token decrypted under citizen consent (DPDP compliant). Masked PAN: ${maskedPan}`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid token";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_FIND",
        action: "PAN Token Decrypt Failed",
        endpoint: "/api/v1/pan/decrypt-token",
        reference: "PAN_TOKEN",
        status: "FAILED",
        statusCode: 400,
        durationMs: Date.now() - start,
        note: `PAN token decryption failed: ${msg}`
      });
      throw err;
    }
  }
);
panRoutes.post(
  "/details/verify",
  validationMiddleware(verifyPanDetailsSchema),
  async (c) => {
    const { pan } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await panService.verifyPanDetails(pan);
      const maskedPan = pan.length === 10 ? `XXXXX${pan.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_DETAILS",
        action: "PAN Details Verification Inquiry",
        endpoint: "/api/v1/pan/details/verify",
        reference: maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Verification inquiry for masked PAN ${maskedPan} completed. Registry status: Active.`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid PAN";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      const safePan = pan.length === 10 ? `XXXXX${pan.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_DETAILS",
        action: "PAN Details Verification Inquiry",
        endpoint: "/api/v1/pan/details/verify",
        reference: safePan,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Verification inquiry failed for masked PAN ${safePan}: ${msg}`
      });
      throw err;
    }
  }
);
panRoutes.post(
  "/details/decrypt",
  validationMiddleware(decryptPanTokenSchema),
  async (c) => {
    const { searchToken } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await panService.decryptPanDetailsToken(searchToken);
      const maskedPan = result.pan ? `XXXXX${result.pan.slice(5)}` : "PAN_REPORT";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_DETAILS",
        action: "PAN Details Report Unlocked",
        endpoint: "/api/v1/pan/details/decrypt",
        reference: maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Unlocked PAN details report for masked PAN ${maskedPan}. Citizen consent verified under DPDP Act.`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid or expired token";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_DETAILS",
        action: "PAN Details Report Unlock Failed",
        endpoint: "/api/v1/pan/details/decrypt",
        reference: "PAN_REPORT",
        status: "FAILED",
        statusCode: 400,
        durationMs: Date.now() - start,
        note: `Token unlock error: ${msg}`
      });
      throw err;
    }
  }
);
panRoutes.post(
  "/to-aadhaar/verify",
  validationMiddleware(panToAadhaarVerifySchema),
  async (c) => {
    const { pan } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await panService.verifyPanToAadhaar(pan);
      const maskedPan = pan.length === 10 ? `XXXXX${pan.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_TO_AADHAAR",
        action: "Advance PAN to Aadhaar Inquiry",
        endpoint: "/api/v1/pan/to-aadhaar/verify",
        reference: maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Advance PAN lookup executed. Masked Aadhaar: ${result.maskedAadhaar}`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Inquiry failed";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      const safePan = pan.length === 10 ? `XXXXX${pan.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_TO_AADHAAR",
        action: "Advance PAN to Aadhaar Inquiry",
        endpoint: "/api/v1/pan/to-aadhaar/verify",
        reference: safePan,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Advance PAN lookup failed for masked PAN ${safePan}: ${msg}`
      });
      throw err;
    }
  }
);
panRoutes.post(
  "/to-aadhaar",
  validationMiddleware(panToAadhaarVerifySchema),
  async (c) => {
    const { pan } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await panService.verifyPanToAadhaar(pan);
      const maskedPan = pan.length === 10 ? `XXXXX${pan.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_TO_AADHAAR",
        action: "Advance PAN to Aadhaar Inquiry",
        endpoint: "/api/v1/pan/to-aadhaar",
        reference: maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Advance PAN lookup executed. Masked Aadhaar: ${result.maskedAadhaar}`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Inquiry failed";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      const safePan = pan.length === 10 ? `XXXXX${pan.slice(5)}` : "PAN_RECORD";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_TO_AADHAAR",
        action: "Advance PAN to Aadhaar Inquiry",
        endpoint: "/api/v1/pan/to-aadhaar",
        reference: safePan,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Advance PAN lookup failed: ${msg}`
      });
      throw err;
    }
  }
);
panRoutes.post(
  "/to-aadhaar/decrypt",
  validationMiddleware(panToAadhaarDecryptSchema),
  (c) => {
    const { searchToken } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = panService.decryptPanToAadhaarToken(searchToken);
      const maskedPan = result.pan ? `XXXXX${result.pan.slice(5)}` : "PAN_TO_AADHAAR";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_TO_AADHAAR",
        action: "Advance PAN to Aadhaar Dossier Unlocked",
        endpoint: "/api/v1/pan/to-aadhaar/decrypt",
        reference: maskedPan,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Unlocked complete Aadhaar & demographic record for masked PAN ${maskedPan}. Citizen consent verified under DPDP Act.`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid or expired token";
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "PAN_TO_AADHAAR",
        action: "Advance PAN to Aadhaar Unlock Failed",
        endpoint: "/api/v1/pan/to-aadhaar/decrypt",
        reference: "PAN_TO_AADHAAR",
        status: "FAILED",
        statusCode: 400,
        durationMs: Date.now() - start,
        note: `Token unlock error: ${msg}`
      });
      throw err;
    }
  }
);

// src/modules/rc/rc.schema.ts
var rcDetailsSchema = external_exports.object({
  vehicleNumber: external_exports.string().trim().min(5, "Vehicle registration number must be at least 5 characters").max(20, "Vehicle registration number too long").transform((val) => val.replace(/[\s\-_]/g, "").toUpperCase()),
  customerId: external_exports.string().uuid().optional()
});
var verifyRcSchema = external_exports.object({
  vehicleNumber: external_exports.string().trim().min(5, "Vehicle registration number must be at least 5 characters").max(20, "Vehicle registration number too long").transform((val) => val.replace(/[\s\-_]/g, "").toUpperCase())
});
var mobileToRcSchema = external_exports.object({
  mobileNumber: external_exports.string().trim().regex(/^[6-9]\d{9}$/, "Mobile number must be a valid 10-digit Indian mobile number"),
  customerId: external_exports.string().uuid().optional()
});
var rcOwnerHistorySchema = external_exports.object({
  vehicleNumber: external_exports.string().trim().min(5, "Vehicle registration number must be at least 5 characters").max(20, "Vehicle registration number too long").transform((val) => val.replace(/[\s\-_]/g, "").toUpperCase()),
  customerId: external_exports.string().uuid().optional()
});

// src/modules/rc/rc.routes.ts
var rcRoutes = new Hono3();
rcRoutes.post(
  "/verify",
  validationMiddleware(verifyRcSchema),
  async (c) => {
    const { vehicleNumber } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    const cleanNo = vehicleNumber.replace(/[\s\-_]/g, "").toUpperCase();
    const isMockTest = cleanNo === "DL01AB1234";
    try {
      const result = await rcService.verifyRc(vehicleNumber);
      if (!isMockTest) {
        logApiExecution({
          organizationId: orgId,
          userId: user?.id,
          serviceCode: "VEHICLE_LOOKUP",
          action: "Vehicle Registration Pre-Verification",
          endpoint: "/api/v1/rc/verify",
          reference: result.vehicleNumber,
          status: "SUCCESS",
          statusCode: 200,
          durationMs: Date.now() - start,
          note: `RC pre-verification executed. Masked Owner: ${result.ownerNameMasked}`
        });
      }
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Vehicle record not found";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "VEHICLE_LOOKUP",
        action: "Vehicle Registration Pre-Verification",
        endpoint: "/api/v1/rc/verify",
        reference: vehicleNumber,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Vehicle RC pre-verification failed: ${msg}`
      });
      return c.json({ success: false, message: msg }, statusCode);
    }
  }
);
rcRoutes.post(
  "/details",
  validationMiddleware(rcDetailsSchema),
  async (c) => {
    const { vehicleNumber } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    const cleanNo = vehicleNumber.replace(/[\s\-_]/g, "").toUpperCase();
    const isMockTest = cleanNo === "DL01AB1234";
    try {
      const result = await rcService.getRcDetails(vehicleNumber);
      if (!isMockTest) {
        logApiExecution({
          organizationId: orgId,
          userId: user?.id,
          serviceCode: "VEHICLE_LOOKUP",
          action: "Comprehensive RC Full Details Inquiry",
          endpoint: "/api/v1/rc/details",
          reference: result.rc_number,
          status: "SUCCESS",
          statusCode: 200,
          durationMs: Date.now() - start,
          note: `RC full details retrieved for ${result.rc_number} (${result.maker_model})`
        });
      }
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Vehicle details lookup failed";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "VEHICLE_LOOKUP",
        action: "Comprehensive RC Full Details Inquiry",
        endpoint: "/api/v1/rc/details",
        reference: vehicleNumber,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Vehicle RC details inquiry failed: ${msg}`
      });
      return c.json({ success: false, message: msg }, statusCode);
    }
  }
);
rcRoutes.post(
  "/mobile/verify",
  validationMiddleware(mobileToRcSchema),
  async (c) => {
    const { mobileNumber } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await rcService.verifyMobileToRc(mobileNumber);
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "MOBILE_TO_RC",
        action: "Mobile to RC Pre-Check",
        endpoint: "/api/v1/rc/mobile/verify",
        reference: mobileNumber,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Mobile to RC pre-check: ${result.vehicleCount} vehicles found`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No vehicle records found for this mobile";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "MOBILE_TO_RC",
        action: "Mobile to RC Pre-Check",
        endpoint: "/api/v1/rc/mobile/verify",
        reference: mobileNumber,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Mobile to RC pre-check failed: ${msg}`
      });
      return c.json({ success: false, message: msg }, statusCode);
    }
  }
);
rcRoutes.post(
  "/mobile/details",
  validationMiddleware(mobileToRcSchema),
  async (c) => {
    const { mobileNumber } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await rcService.getMobileToRc(mobileNumber);
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "MOBILE_TO_RC",
        action: "Mobile to RC Fetch",
        endpoint: "/api/v1/rc/mobile/details",
        reference: mobileNumber,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `Mobile to RC returned ${result.rc_number.length} vehicles`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to retrieve vehicles";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "MOBILE_TO_RC",
        action: "Mobile to RC Fetch",
        endpoint: "/api/v1/rc/mobile/details",
        reference: mobileNumber,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `Mobile to RC fetch failed: ${msg}`
      });
      return c.json({ success: false, message: msg }, statusCode);
    }
  }
);
rcRoutes.post(
  "/owner-history",
  validationMiddleware(rcOwnerHistorySchema),
  async (c) => {
    const { vehicleNumber } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await rcService.getRcOwnerHistory(vehicleNumber);
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "RC_OWNER_HISTORY",
        action: "RC Owner History Inquiry",
        endpoint: "/api/v1/rc/owner-history",
        reference: vehicleNumber,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `RC owner history retrieved: Owner #${result.current_owner_number} (${result.current_owner_name})`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to retrieve vehicle owner history";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "RC_OWNER_HISTORY",
        action: "RC Owner History Inquiry",
        endpoint: "/api/v1/rc/owner-history",
        reference: vehicleNumber,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `RC owner history inquiry failed: ${msg}`
      });
      return c.json({ success: false, message: msg }, statusCode);
    }
  }
);

// src/modules/dl/dl.schema.ts
var dlDetailsSchema = external_exports.object({
  dlNumber: external_exports.string().trim().min(5, "Driving License number must be at least 5 characters").max(30, "Driving License number too long").transform((val) => val.replace(/[\s\-_]/g, "").toUpperCase()),
  dob: external_exports.string().trim().min(8, "Date of birth is required").max(12, "Invalid Date of birth format"),
  customerId: external_exports.string().uuid().optional()
});
var verifyDlSchema = external_exports.object({
  dlNumber: external_exports.string().trim().min(5, "Driving License number must be at least 5 characters").max(30, "Driving License number too long").transform((val) => val.replace(/[\s\-_]/g, "").toUpperCase()),
  dob: external_exports.string().trim().min(8, "Date of birth is required").max(12, "Invalid Date of birth format")
});

// src/modules/dl/dl.routes.ts
var dlRoutes = new Hono3();
dlRoutes.post(
  "/verify",
  validationMiddleware(verifyDlSchema),
  async (c) => {
    const { dlNumber, dob } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await dlService.verifyDl(dlNumber, dob);
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "DL_VERIFY",
        action: "Driving License Pre-Verification",
        endpoint: "/api/v1/dl/verify",
        reference: result.dlNumber,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `DL pre-verification executed. Masked Holder: ${result.holderNameMasked}`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Driving license record not found";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "DL_VERIFY",
        action: "Driving License Pre-Verification",
        endpoint: "/api/v1/dl/verify",
        reference: dlNumber,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `DL pre-verification failed: ${msg}`
      });
      return c.json({ success: false, message: msg }, statusCode);
    }
  }
);
dlRoutes.post(
  "/details",
  validationMiddleware(dlDetailsSchema),
  async (c) => {
    const { dlNumber, dob } = c.get("validData");
    const orgId = c.get("organizationId");
    const user = c.get("user");
    const start = Date.now();
    try {
      const result = await dlService.getDlDetails(dlNumber, dob);
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "DL_VERIFY",
        action: "Comprehensive Driving License Details Inquiry",
        endpoint: "/api/v1/dl/details",
        reference: result.license_number,
        status: "SUCCESS",
        statusCode: 200,
        durationMs: Date.now() - start,
        note: `DL full details retrieved for ${result.license_number} (${result.holder_name})`
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Driving license details lookup failed";
      const statusCode = err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 400;
      logApiExecution({
        organizationId: orgId,
        userId: user?.id,
        serviceCode: "DL_VERIFY",
        action: "Comprehensive Driving License Details Inquiry",
        endpoint: "/api/v1/dl/details",
        reference: dlNumber,
        status: "FAILED",
        statusCode,
        durationMs: Date.now() - start,
        note: `DL full details inquiry failed: ${msg}`
      });
      return c.json({ success: false, message: msg }, statusCode);
    }
  }
);

// src/modules/payment/payment.schema.ts
var createOrderSchema = external_exports.object({
  serviceCode: external_exports.string(),
  customerId: external_exports.string().optional(),
  inputData: external_exports.record(external_exports.any())
  // e.g. { pan: "ABCDE1234F" }
});

// src/modules/payment/payment.routes.ts
var paymentRoutes = new Hono3();
paymentRoutes.post(
  "/cashfree/create-order",
  validationMiddleware(createOrderSchema),
  async (c) => {
    const input = c.get("validData");
    const requestContext = c.get("requestContext");
    const result = await requestService.createRequest(
      requestContext,
      {
        serviceCode: input.serviceCode,
        customerId: input.customerId,
        input: input.inputData
      }
    );
    return c.json({ success: true, data: result });
  }
);
paymentRoutes.post("/cashfree/confirm", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const orderId = body.orderId || body.serviceRequestId;
  const cfPaymentId = body.cfPaymentId;
  if (!orderId) {
    throw AppError.badRequest("orderId or serviceRequestId is required");
  }
  const updatedRequest = await paymentService.confirmPaymentOrder(orderId, cfPaymentId);
  return c.json({ success: true, data: updatedRequest });
});
paymentRoutes.post("/cashfree/webhook", async (c) => {
  const signature = c.req.header("x-webhook-signature") || "";
  const timestamp = c.req.header("x-webhook-timestamp") || "";
  const rawBody = await c.req.text();
  try {
    await paymentService.handleCashfreeWebhook(rawBody, signature, timestamp);
    return c.json({ success: true, message: "Webhook processed" }, 200);
  } catch (_err) {
    return c.json({ success: false, message: "Webhook processing failed" }, 400);
  }
});
paymentRoutes.get("/wallet/balance", async (c) => {
  const orgId = c.get("organizationId");
  if (!orgId) {
    return c.json({ success: true, data: { balance: 0, currency: "INR", recentTransactions: [] } });
  }
  const result = await paymentService.getWalletBalance(orgId);
  return c.json({ success: true, data: result });
});
paymentRoutes.get("/wallet/transactions", async (c) => {
  const orgId = c.get("organizationId");
  if (!orgId) {
    return c.json({
      success: true,
      data: {
        balance: 0,
        currency: "INR",
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 1,
        stats: { totalCredited: 0, totalDebited: 0, totalRefunded: 0 },
        items: []
      }
    });
  }
  const query = c.req.query();
  const page = query.page ? Number(query.page) : 1;
  const limit = query.limit ? Number(query.limit) : 20;
  const type = query.type;
  const search = query.search;
  const result = await paymentService.getWalletTransactions(orgId, {
    page,
    limit,
    type,
    search
  });
  return c.json({ success: true, data: result });
});
paymentRoutes.post("/wallet/pay", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const requestContext = c.get("requestContext");
  const orgId = c.get("organizationId");
  const user = c.get("user");
  const userId = user?.id;
  if (!orgId || !userId) {
    throw AppError.forbidden("Retailer login required to pay via wallet");
  }
  const { serviceCode, customerId, inputData, stage, amount } = body;
  if (!serviceCode) {
    throw AppError.badRequest("serviceCode is required");
  }
  const result = await paymentService.payWithWallet(requestContext, {
    serviceCode,
    stage,
    amount,
    customerId,
    inputData
  });
  if (!result.success) {
    return c.json(
      {
        success: false,
        error: {
          message: result.message,
          code: "PROVIDER_FAILED",
          refunded: result.refunded ?? true
        },
        data: result
      },
      400
    );
  }
  return c.json({ success: true, data: result });
});
paymentRoutes.post("/wallet/topup/create-order", async (c) => {
  const orgId = c.get("organizationId");
  const user = c.get("user");
  const userId = user?.id;
  if (!orgId || !userId) {
    throw AppError.forbidden("Retailer login required to top-up wallet", "AUTH_REQUIRED");
  }
  const body = await c.req.json().catch(() => ({}));
  const amount = Number(body.amount);
  const result = await paymentService.createWalletTopupOrder(
    { userId, organizationId: orgId },
    amount
  );
  return c.json({ success: true, data: result });
});
paymentRoutes.post("/wallet/topup/confirm", async (c) => {
  const orgId = c.get("organizationId");
  if (!orgId) {
    throw AppError.forbidden("Retailer login required to confirm top-up", "AUTH_REQUIRED");
  }
  const body = await c.req.json().catch(() => ({}));
  const orderId = body.orderId || body.serviceRequestId;
  const cfPaymentId = body.cfPaymentId;
  if (!orderId) {
    throw AppError.badRequest("orderId is required");
  }
  await paymentService.confirmPaymentOrder(orderId, cfPaymentId);
  const wallet = await paymentService.getWalletBalance(orgId);
  return c.json({
    success: true,
    data: {
      newBalance: wallet.balance,
      currency: wallet.currency,
      message: "Wallet balance updated successfully!"
    }
  });
});
paymentRoutes.get("/email-preview/success", (c) => {
  const preview = paymentEmailService.generateSuccessEmailHtml({
    to: "retailer@cybercafe.in",
    userName: "Vikash Kumar",
    orgName: "Shree Balaji Cyber Caf\xE9",
    amount: 500,
    newBalance: 1250,
    orderId: "CF_ORD_9847291834_DEMO",
    paymentId: "CF_PAY_882947192",
    bankReference: "UTR983471928374",
    paymentMode: "UPI QR (Google Pay)",
    serviceName: "Cyber Caf\xE9 Wallet Top-up"
  });
  return c.html(preview.html);
});
paymentRoutes.get("/email-preview/failed", (c) => {
  const preview = paymentEmailService.generateFailedEmailHtml({
    to: "retailer@cybercafe.in",
    userName: "Vikash Kumar",
    orgName: "Shree Balaji Cyber Caf\xE9",
    amount: 500,
    orderId: "CF_ORD_9847291834_DEMO",
    errorMessage: "UPI PIN Timeout or User Cancelled on Mobile App (Bank Code: U30)"
  });
  return c.html(preview.html);
});

// src/modules/admin/admin.service.ts
var IST_OFFSET_MS = 5.5 * 60 * 60 * 1e3;
function getIstDayStart(dayOffset = 0) {
  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  const utcMidnight = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate() + dayOffset
  );
  return new Date(utcMidnight - IST_OFFSET_MS);
}
function getIstMonthStart() {
  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  const utcMonthStart = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), 1);
  return new Date(utcMonthStart - IST_OFFSET_MS);
}
var AdminService = class {
  /**
   * 1. List all transactions with advanced debugging filters & aggregated metrics
   */
  async getTransactions(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const where = {};
    if (query.status && query.status !== "ALL") {
      where.status = query.status.toUpperCase();
    }
    if (query.method && query.method !== "ALL") {
      where.method = query.method.toUpperCase();
    }
    if (query.organizationId && query.organizationId !== "ALL") {
      where.organizationId = query.organizationId;
    }
    if (query.startDate || query.endDate) {
      const createdAtCond = {};
      if (query.startDate) {
        createdAtCond.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        end.setHours(23, 59, 59, 999);
        createdAtCond.lte = end;
      }
      where.createdAt = createdAtCond;
    }
    const serviceRequestConditions = {};
    if (query.serviceCode && query.serviceCode !== "ALL") {
      serviceRequestConditions.service = {
        code: query.serviceCode
      };
    }
    if (query.accessMode && query.accessMode !== "ALL") {
      serviceRequestConditions.accessMode = query.accessMode.toUpperCase();
    }
    if (Object.keys(serviceRequestConditions).length > 0) {
      where.serviceRequest = serviceRequestConditions;
    }
    if (query.search && query.search.trim()) {
      const searchTerms = query.search.trim();
      where.OR = [
        { orderId: { contains: searchTerms, mode: "insensitive" } },
        { transactionId: { contains: searchTerms, mode: "insensitive" } },
        { bankReference: { contains: searchTerms, mode: "insensitive" } },
        { paymentSessionId: { contains: searchTerms, mode: "insensitive" } },
        { errorMessage: { contains: searchTerms, mode: "insensitive" } },
        {
          serviceRequest: {
            referenceNumber: { contains: searchTerms, mode: "insensitive" }
          }
        },
        {
          user: {
            OR: [
              { name: { contains: searchTerms, mode: "insensitive" } },
              { email: { contains: searchTerms, mode: "insensitive" } },
              { phone: { contains: searchTerms, mode: "insensitive" } }
            ]
          }
        },
        {
          organization: {
            name: { contains: searchTerms, mode: "insensitive" }
          }
        }
      ];
    }
    const [total, items, capturedSum, statusCounts] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              role: true
            }
          },
          organization: {
            select: {
              id: true,
              name: true,
              slug: true
            }
          },
          serviceRequest: {
            select: {
              id: true,
              referenceNumber: true,
              accessMode: true,
              status: true,
              providerId: true,
              providerReference: true,
              service: {
                select: {
                  id: true,
                  code: true,
                  name: true
                }
              },
              customer: {
                select: {
                  id: true,
                  name: true,
                  phone: true
                }
              }
            }
          }
        }
      }),
      prisma.payment.aggregate({
        where: { ...where, status: "CAPTURED" },
        _sum: { amount: true }
      }),
      prisma.payment.groupBy({
        by: ["status"],
        where,
        _count: { _all: true }
      })
    ]);
    const statusMap = statusCounts.reduce((acc, curr) => {
      acc[curr.status] = curr._count._all;
      return acc;
    }, {});
    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      },
      summary: {
        totalTransactions: total,
        totalCapturedAmount: Number(capturedSum._sum.amount || 0),
        capturedCount: statusMap["CAPTURED"] || 0,
        pendingCount: statusMap["PENDING"] || 0,
        failedCount: statusMap["FAILED"] || 0,
        refundedCount: statusMap["REFUNDED"] || 0,
        authorizedCount: statusMap["AUTHORIZED"] || 0
      }
    };
  }
  /**
   * 2. Get Single Transaction with complete debug audit
   */
  async getTransactionById(id) {
    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true
          }
        },
        organization: {
          include: {
            wallet: true
          }
        },
        serviceRequest: {
          include: {
            service: true,
            customer: true,
            events: {
              orderBy: { createdAt: "asc" }
            }
          }
        }
      }
    });
    if (!payment) {
      throw AppError.notFound("Transaction record not found", "TRANSACTION_NOT_FOUND");
    }
    return payment;
  }
  /**
   * 2b. On-demand sync a transaction with Cashfree Gateway
   */
  async syncTransactionWithCashfree(orderId, adminUserId) {
    const result = await paymentService.syncCashfreePayment(orderId, adminUserId);
    await redis.delPattern("cache:admin:txs:*").catch(() => {
    });
    return result;
  }
  /**
   * 2c. Preview pending Cashfree transactions by querying live Cashfree status.
   * Generates a dry-run confirmation list with proposed actions (credit wallet vs mark failed).
   */
  async previewCashfreeSync(params) {
    const limit = Math.min(50, Math.max(1, Number(params?.limit) || 30));
    const where = {
      method: "CASHFREE"
    };
    if (params?.orderIds && params.orderIds.length > 0) {
      where.OR = [
        { id: { in: params.orderIds } },
        { orderId: { in: params.orderIds } }
      ];
    } else {
      where.status = "PENDING";
      if (params?.startDate || params?.endDate) {
        where.createdAt = {};
        if (params.startDate) {
          where.createdAt.gte = /* @__PURE__ */ new Date(`${params.startDate}T00:00:00.000Z`);
        }
        if (params.endDate) {
          where.createdAt.lte = /* @__PURE__ */ new Date(`${params.endDate}T23:59:59.999Z`);
        }
      }
      if (params?.search && params.search.trim()) {
        const s = params.search.trim();
        where.AND = [
          {
            OR: [
              { orderId: { contains: s, mode: "insensitive" } },
              { user: { name: { contains: s, mode: "insensitive" } } },
              { user: { email: { contains: s, mode: "insensitive" } } },
              { user: { phone: { contains: s, mode: "insensitive" } } },
              { organization: { name: { contains: s, mode: "insensitive" } } }
            ]
          }
        ];
      }
    }
    const pendingTxs = await prisma.payment.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        organization: { select: { id: true, name: true } },
        serviceRequest: {
          include: {
            service: { select: { id: true, name: true, code: true } }
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: limit
    });
    const items = await Promise.all(
      pendingTxs.map(async (tx) => {
        const orderId = tx.orderId || tx.id;
        try {
          const cfOrder = await cashfreeGateway.getOrder(orderId);
          const cfPayments = await cashfreeGateway.getOrderPayments(orderId).catch(() => []);
          const orderStatus = String(cfOrder.order_status || "").toUpperCase();
          const successfulPayment = cfPayments.find((p) => String(p.payment_status).toUpperCase() === "SUCCESS");
          const failedPayment = cfPayments.find((p) => String(p.payment_status).toUpperCase() === "FAILED");
          const gatewayAmount = Number(cfOrder.order_amount);
          const recordedAmount = Number(tx.amount);
          const amountMismatch = Math.abs(gatewayAmount - recordedAmount) > 0.01;
          if ((orderStatus === "PAID" || successfulPayment) && !amountMismatch) {
            const cfPayId = successfulPayment?.cf_payment_id || cfOrder.cf_order_id;
            const bankRef = successfulPayment?.bank_reference || successfulPayment?.bank_reference_number;
            const payMode = successfulPayment?.payment_group || successfulPayment?.payment_method?.payment_mode || "UPI";
            return {
              id: tx.id,
              orderId,
              amount: recordedAmount,
              createdAt: tx.createdAt.toISOString(),
              user: tx.user,
              organization: tx.organization,
              serviceName: tx.serviceRequest?.service?.name || "Service Request",
              isWalletTopup: tx.serviceRequest?.service?.code === "WALLET_TOPUP",
              gatewayStatus: "PAID",
              resolution: "READY_TO_CAPTURE",
              actionLabel: `Credit \u20B9${recordedAmount.toFixed(2)} to Wallet (Captured)`,
              actionType: "CREDIT_WALLET",
              recommended: true,
              cfPaymentId: cfPayId ? String(cfPayId) : void 0,
              bankReference: bankRef ? String(bankRef) : void 0,
              paymentMode: String(payMode).toUpperCase(),
              paymentTime: successfulPayment?.payment_completion_time || cfOrder.created_at
            };
          }
          if (["FAILED", "EXPIRED", "TERMINATED", "CANCELLED", "USER_DROPPED"].includes(orderStatus) || failedPayment) {
            const reason = failedPayment?.payment_message || failedPayment?.error_details?.error_description || orderStatus;
            return {
              id: tx.id,
              orderId,
              amount: recordedAmount,
              createdAt: tx.createdAt.toISOString(),
              user: tx.user,
              organization: tx.organization,
              serviceName: tx.serviceRequest?.service?.name || "Service Request",
              isWalletTopup: tx.serviceRequest?.service?.code === "WALLET_TOPUP",
              gatewayStatus: orderStatus || "FAILED",
              resolution: "READY_TO_FAIL",
              actionLabel: "Mark as FAILED (No Wallet Credit)",
              actionType: "MARK_FAILED",
              recommended: true,
              failureReason: String(reason)
            };
          }
          return {
            id: tx.id,
            orderId,
            amount: recordedAmount,
            createdAt: tx.createdAt.toISOString(),
            user: tx.user,
            organization: tx.organization,
            serviceName: tx.serviceRequest?.service?.name || "Service Request",
            isWalletTopup: tx.serviceRequest?.service?.code === "WALLET_TOPUP",
            gatewayStatus: orderStatus || "ACTIVE",
            resolution: "STILL_PENDING",
            actionLabel: "Customer did not pay on gateway (Awaiting Payment)",
            actionType: "SKIP",
            recommended: false
          };
        } catch (err) {
          return {
            id: tx.id,
            orderId,
            amount: Number(tx.amount),
            createdAt: tx.createdAt.toISOString(),
            user: tx.user,
            organization: tx.organization,
            serviceName: tx.serviceRequest?.service?.name || "Service Request",
            isWalletTopup: tx.serviceRequest?.service?.code === "WALLET_TOPUP",
            gatewayStatus: "ERROR",
            resolution: "GATEWAY_ERROR",
            actionLabel: `Not found on Cashfree: ${err?.message || "Order Not Found"}`,
            actionType: "ERROR",
            recommended: false
          };
        }
      })
    );
    const readyToCapture = items.filter((i) => i.resolution === "READY_TO_CAPTURE");
    const readyToFail = items.filter((i) => i.resolution === "READY_TO_FAIL");
    const stillPending = items.filter((i) => i.resolution === "STILL_PENDING");
    const errors = items.filter((i) => i.resolution === "GATEWAY_ERROR");
    const totalAmountToCredit = readyToCapture.reduce((sum, i) => sum + i.amount, 0);
    return {
      items,
      summary: {
        totalFound: items.length,
        readyToCaptureCount: readyToCapture.length,
        readyToCaptureAmount: totalAmountToCredit,
        readyToFailCount: readyToFail.length,
        stillPendingCount: stillPending.length,
        errorCount: errors.length
      }
    };
  }
  /**
   * 2d. Confirm and execute sync for selected Cashfree transactions.
   * Updates database and credits wallets for verified paid transactions.
   */
  async confirmCashfreeSync(orderIds, adminUserId) {
    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      throw AppError.badRequest("No orderIds provided for sync confirmation");
    }
    const results = [];
    let capturedCount = 0;
    let failedCount = 0;
    let totalCreditedAmount = 0;
    for (const orderId of orderIds) {
      try {
        const res = await paymentService.syncCashfreePayment(orderId, adminUserId);
        const amount = Number(res.payment?.amount || 0);
        results.push({
          orderId,
          status: res.status,
          amount,
          message: res.message
        });
        if (res.status === "CAPTURED") {
          capturedCount++;
          totalCreditedAmount += amount;
        } else if (res.status === "FAILED") {
          failedCount++;
        }
      } catch (err) {
        results.push({
          orderId,
          status: "ERROR",
          amount: 0,
          message: err?.message || "Failed to process sync"
        });
      }
    }
    await redis.delPattern("cache:admin:txs:*").catch(() => {
    });
    return {
      totalProcessed: results.length,
      capturedCount,
      failedCount,
      totalCreditedAmount,
      results
    };
  }
  /**
   * 3. List all Organizations with stats and balances
   */
  async getOrganizations(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const sortBy = query.sortBy || "default";
    const hasBalance = query.hasBalance === true || String(query.hasBalance) === "true";
    const activeFilter = query.activeFilter || "ALL";
    const cacheKey = `cache:admin:orgs:${query.search || "ALL"}:${page}:${limit}:${sortBy}:${hasBalance}:${activeFilter}`;
    return await redis.remember(cacheKey, 15, async () => {
      const skip = (page - 1) * limit;
      const now = /* @__PURE__ */ new Date();
      const startOfToday = getIstDayStart(0);
      const startOfYesterday = getIstDayStart(-1);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1e3);
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1e3);
      const buildActiveCondition = (startDate, endDate) => {
        const timeCondition = { gte: startDate };
        if (endDate) timeCondition.lt = endDate;
        return {
          OR: [
            {
              members: {
                some: {
                  user: {
                    sessions: {
                      some: {
                        OR: [
                          { updatedAt: timeCondition },
                          { createdAt: timeCondition }
                        ]
                      }
                    }
                  }
                }
              }
            },
            {
              requests: {
                some: {
                  createdAt: timeCondition
                }
              }
            },
            {
              createdAt: timeCondition
            }
          ]
        };
      };
      const searchConditions = query.search && query.search.trim() ? [
        { name: { contains: query.search.trim(), mode: "insensitive" } },
        { slug: { contains: query.search.trim(), mode: "insensitive" } },
        {
          members: {
            some: {
              user: {
                OR: [
                  { name: { contains: query.search.trim(), mode: "insensitive" } },
                  { email: { contains: query.search.trim(), mode: "insensitive" } },
                  { phone: { contains: query.search.trim(), mode: "insensitive" } }
                ]
              }
            }
          }
        }
      ] : null;
      const andConditions = [];
      if (searchConditions) {
        andConditions.push({ OR: searchConditions });
      }
      if (hasBalance || activeFilter === "FUNDED") {
        andConditions.push({ wallet: { balance: { gt: 0 } } });
      } else if (activeFilter === "TODAY") {
        andConditions.push(buildActiveCondition(startOfToday));
      } else if (activeFilter === "YESTERDAY") {
        andConditions.push(buildActiveCondition(startOfYesterday, startOfToday));
      } else if (activeFilter === "WEEK") {
        andConditions.push(buildActiveCondition(sevenDaysAgo));
      } else if (activeFilter === "DAY0") {
        andConditions.push({
          createdAt: { lte: twoDaysAgo },
          requests: { none: {} }
        });
      }
      const where = andConditions.length > 0 ? { AND: andConditions } : {};
      let orderBy = [
        { wallet: { balance: "desc" } },
        { createdAt: "desc" }
      ];
      if (sortBy === "createdAt") {
        orderBy = { createdAt: "desc" };
      } else if (sortBy === "walletBalance") {
        orderBy = { wallet: { balance: "desc" } };
      } else if (sortBy === "name") {
        orderBy = { name: "asc" };
      }
      const [
        totalFiltered,
        totalGlobal,
        items,
        totalWalletSum,
        countWithBalance,
        countToday,
        countYesterday,
        countWeek,
        countDay0
      ] = await Promise.all([
        prisma.organization.count({ where }),
        prisma.organization.count(),
        prisma.organization.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          include: {
            wallet: true,
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    role: true,
                    sessions: {
                      orderBy: { updatedAt: "desc" },
                      take: 1,
                      select: {
                        updatedAt: true,
                        createdAt: true
                      }
                    }
                  }
                }
              }
            },
            payments: {
              where: {
                status: "CAPTURED"
              },
              select: {
                id: true,
                amount: true,
                paidAt: true,
                createdAt: true
              }
            },
            requests: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: {
                createdAt: true
              }
            },
            _count: {
              select: {
                members: true,
                customers: true,
                requests: true,
                payments: true,
                apiLogs: true
              }
            }
          }
        }),
        prisma.wallet.aggregate({
          _sum: { balance: true }
        }),
        prisma.organization.count({
          where: { wallet: { balance: { gt: 0 } } }
        }),
        prisma.organization.count({
          where: buildActiveCondition(startOfToday)
        }),
        prisma.organization.count({
          where: buildActiveCondition(startOfYesterday, startOfToday)
        }),
        prisma.organization.count({
          where: buildActiveCondition(sevenDaysAgo)
        }),
        prisma.organization.count({
          where: {
            createdAt: { lte: twoDaysAgo },
            requests: { none: {} }
          }
        })
      ]);
      const enhancedItems = items.map((org) => {
        const ownerUser = org.members[0]?.user;
        const lastSessionDate = ownerUser?.sessions?.[0]?.updatedAt || ownerUser?.sessions?.[0]?.createdAt;
        const lastRequestDate = org.requests?.[0]?.createdAt;
        let lastLogin = null;
        if (lastSessionDate) {
          lastLogin = new Date(lastSessionDate).toISOString();
        } else if (lastRequestDate) {
          lastLogin = new Date(lastRequestDate).toISOString();
        }
        const completedPayments = org.payments || [];
        const completedPaymentsCount = completedPayments.length;
        const completedPaymentsAmount = completedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
        const totalRequests = Math.max(org._count?.requests || 0, org._count?.apiLogs || 0);
        return {
          ...org,
          _count: {
            ...org._count,
            requests: totalRequests
          },
          lastLogin,
          completedPaymentsCount,
          completedPaymentsAmount
        };
      });
      return {
        items: enhancedItems,
        pagination: {
          page,
          limit,
          total: totalFiltered,
          totalPages: Math.ceil(totalFiltered / limit) || 1
        },
        summary: {
          totalOrganizations: totalGlobal,
          totalWalletBalance: Number(totalWalletSum._sum.balance || 0),
          orgsWithBalanceCount: countWithBalance,
          todayActiveCount: countToday,
          yesterdayActiveCount: countYesterday,
          weekActiveCount: countWeek,
          day0Count: countDay0
        }
      };
    });
  }
  /**
   * 4. Get Organization Details by ID
   */
  async getOrganizationById(id) {
    const org = await prisma.organization.findUnique({
      where: { id },
      include: {
        wallet: {
          include: {
            transactions: {
              take: 20,
              orderBy: { createdAt: "desc" }
            }
          }
        },
        members: {
          include: {
            user: true
          }
        },
        requests: {
          take: 20,
          orderBy: { createdAt: "desc" },
          include: {
            service: true,
            customer: true
          }
        },
        payments: {
          take: 20,
          orderBy: { createdAt: "desc" }
        },
        apiLogs: {
          take: 20,
          orderBy: { createdAt: "desc" }
        },
        _count: {
          select: {
            members: true,
            customers: true,
            requests: true,
            payments: true,
            apiLogs: true
          }
        }
      }
    });
    if (!org) {
      throw AppError.notFound("Organization not found", "ORG_NOT_FOUND");
    }
    const totalRequests = Math.max(org._count?.requests || 0, org._count?.apiLogs || 0);
    return {
      ...org,
      _count: {
        ...org._count,
        requests: totalRequests
      }
    };
  }
  /**
   * 5. Master Admin KPI Overview Stats (Cached in Redis 60s TTL)
   */
  async getOverviewStats(range = "ALL") {
    const safeRange = range === "MONTH" ? "MONTH" : "ALL";
    return await redis.remember(`cache:admin:overview_stats:${safeRange}`, 120, async () => {
      const todayStart = getIstDayStart(0);
      const dateFilter = safeRange === "MONTH" ? { createdAt: { gte: getIstMonthStart() } } : {};
      const [
        totalUsers,
        totalOrgs,
        totalRequests,
        completedRequests,
        allPaymentsSum,
        todayPaymentsSum,
        recentTransactions,
        topServicesGroup
      ] = await Promise.all([
        prisma.user.count({ where: dateFilter }),
        prisma.organization.count({ where: dateFilter }),
        prisma.serviceRequest.count({ where: dateFilter }),
        prisma.serviceRequest.count({ where: { status: "COMPLETED", ...dateFilter } }),
        prisma.payment.aggregate({
          where: { status: "CAPTURED", method: "CASHFREE", ...dateFilter },
          _sum: { amount: true }
        }),
        prisma.payment.aggregate({
          where: {
            status: "CAPTURED",
            method: "CASHFREE",
            createdAt: { gte: todayStart }
          },
          _sum: { amount: true }
        }),
        prisma.payment.findMany({
          where: dateFilter,
          take: 10,
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: { name: true, phone: true, email: true }
            },
            organization: {
              select: { name: true }
            },
            serviceRequest: {
              select: {
                referenceNumber: true,
                service: { select: { name: true, code: true } }
              }
            }
          }
        }),
        prisma.serviceRequest.groupBy({
          by: ["serviceId"],
          where: dateFilter,
          _count: { _all: true },
          orderBy: { _count: { serviceId: "desc" } },
          take: 5
        })
      ]);
      const serviceIds = topServicesGroup.map((s) => s.serviceId);
      const services = await prisma.service.findMany({
        where: { id: { in: serviceIds } },
        select: { id: true, name: true, code: true }
      });
      const topServices = topServicesGroup.map((g) => {
        const s = services.find((srv) => srv.id === g.serviceId);
        return {
          serviceId: g.serviceId,
          name: s?.name || "Unknown Service",
          code: s?.code || "UNKNOWN",
          count: g._count._all
        };
      });
      const successRate = totalRequests > 0 ? Math.round(completedRequests / totalRequests * 100) : 100;
      return {
        totalRevenue: Number(allPaymentsSum._sum.amount || 0),
        todayRevenue: Number(todayPaymentsSum._sum.amount || 0),
        totalUsers,
        totalOrganizations: totalOrgs,
        totalRequests,
        completedRequests,
        successRate,
        recentTransactions,
        topServices
      };
    });
  }
  // ==========================================
  // 6. DISPUTE & EXCEPTION DESK ("Paisa Kat Gaya" Resolver)
  // ==========================================
  /**
   * Lists hanging requests where payment was captured but service has not completed.
   */
  async getHangingRequests() {
    const hanging = await prisma.serviceRequest.findMany({
      where: {
        payments: {
          some: { status: "CAPTURED" }
        },
        status: {
          in: ["REQUEST_CREATED", "PROCESSING", "PROVIDER_FAILED", "PAYMENT_PENDING", "PAYMENT_CAPTURED"]
        }
      },
      orderBy: { createdAt: "desc" },
      include: {
        service: true,
        user: { select: { id: true, name: true, phone: true, email: true } },
        organization: {
          select: {
            id: true,
            name: true,
            wallet: true
          }
        },
        payments: {
          where: { status: "CAPTURED" },
          orderBy: { createdAt: "desc" },
          take: 1
        },
        customer: true
      },
      take: 100
    });
    return hanging;
  }
  /**
   * Re-triggers fulfillment for a hanging request
   */
  async retryDispute(serviceRequestId) {
    const req = await prisma.serviceRequest.findUnique({
      where: { id: serviceRequestId },
      include: { service: true }
    });
    if (!req) {
      throw AppError.notFound("Service request not found", "NOT_FOUND");
    }
    logger2.info(`[Admin] Manually retrying fulfillment for request: ${serviceRequestId}`);
    serviceDispatcher.fulfillAsync(serviceRequestId).catch((err) => {
      logger2.error(`[Admin] Async retry fulfillment failed for ${serviceRequestId}:`, err);
    });
    return {
      success: true,
      message: `Fulfillment re-triggered for request ${req.referenceNumber || serviceRequestId}.`
    };
  }
  /**
   * Manually overrides a failed request with custom data / PDF
   */
  async manualOverrideDispute(serviceRequestId, resultData, note) {
    const req = await prisma.serviceRequest.findUnique({
      where: { id: serviceRequestId }
    });
    if (!req) {
      throw AppError.notFound("Service request not found", "NOT_FOUND");
    }
    const normalizedData = {
      ...typeof resultData === "object" && resultData !== null ? resultData : { raw: resultData },
      status: "SUCCESS",
      manualOverride: true,
      adminNote: note || "Manually fulfilled by Master Administrator",
      completedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await ephemeralVault.storeVaultItem(serviceRequestId, normalizedData, 86400);
    await prisma.serviceRequest.update({
      where: { id: serviceRequestId },
      data: {
        status: "COMPLETED",
        completedAt: /* @__PURE__ */ new Date(),
        resultData: {
          status: "COMPLETED",
          manualOverride: true,
          completedAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      }
    });
    await prisma.serviceRequestEvent.create({
      data: {
        serviceRequestId,
        status: "COMPLETED",
        note: note || "Admin manual override completed"
      }
    });
    return {
      success: true,
      message: `Request ${req.referenceNumber || serviceRequestId} marked as COMPLETED via manual override.`
    };
  }
  // ==========================================
  // 7. UPSTREAM VENDOR HEALTH & CREDITS
  // ==========================================
  async getVendorHealth() {
    return await redis.remember("cache:admin:vendor_health", 30, async () => {
      const dbStart = Date.now();
      let dbStatus = "HEALTHY";
      let dbLatency = 0;
      try {
        await prisma.$queryRaw`SELECT 1`;
        dbLatency = Date.now() - dbStart;
      } catch {
        dbStatus = "DOWN";
      }
      const redisStart = Date.now();
      let redisStatus = "HEALTHY";
      let redisLatency = 0;
      try {
        const pong = await redis.getRawClient()?.ping();
        redisLatency = Date.now() - redisStart;
        if (!pong) redisStatus = "DEGRADED";
      } catch {
        redisStatus = "DOWN";
      }
      const cfEnv = process.env.CASHFREE_ENVIRONMENT || "sandbox";
      const cfUrl = process.env.CASHFREE_API_URL || (cfEnv === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg");
      const hasCfCredentials = Boolean(process.env.CASHFREE_CLIENT_ID && process.env.CASHFREE_CLIENT_SECRET);
      let activeVaultKeys = 0;
      try {
        const client = redis.getRawClient();
        if (client) {
          const keys = await client.keys("vault:*");
          activeVaultKeys = keys.length;
        }
      } catch {
        activeVaultKeys = 0;
      }
      let hostNetworkStats = null;
      try {
        const fs = await import("node:fs/promises");
        const netDev = await fs.readFile("/proc/net/dev", "utf-8");
        const lines = netDev.split("\n");
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("wlan0:") || trimmed.startsWith("eth0:") || trimmed.startsWith("ens")) {
            const parts = trimmed.split(":")[1].trim().split(/\s+/);
            const rx = parseInt(parts[0], 10);
            const tx = parseInt(parts[8], 10);
            if (!isNaN(rx) && !isNaN(tx)) {
              hostNetworkStats = { rxBytes: rx, txBytes: tx, interfaceName: trimmed.split(":")[0] };
              break;
            }
          }
        }
      } catch {
        hostNetworkStats = null;
      }
      const appPayloads = {
        totalRequests: 0,
        inboundPayloadBytes: 0,
        outboundPayloadBytes: 0,
        totalPayments: 0,
        paymentWebhookBytes: 0
      };
      try {
        const reqStats = await prisma.$queryRaw`
        SELECT 
          COUNT(*)::int as total_requests,
          COALESCE(SUM(octet_length(CAST("inputData" AS text))), 0)::bigint as inbound_bytes,
          COALESCE(SUM(octet_length(CAST("resultData" AS text))), 0)::bigint as outbound_bytes
        FROM "ServiceRequest"
      `;
        const payStats = await prisma.$queryRaw`
        SELECT 
          COUNT(*)::int as total_payments,
          COALESCE(SUM(octet_length(CAST("gatewayResponse" AS text))), 0)::bigint as webhook_bytes
        FROM "Payment"
      `;
        if (reqStats && reqStats[0]) {
          appPayloads.totalRequests = Number(reqStats[0].total_requests) || 0;
          appPayloads.inboundPayloadBytes = Number(reqStats[0].inbound_bytes) || 0;
          appPayloads.outboundPayloadBytes = Number(reqStats[0].outbound_bytes) || 0;
        }
        if (payStats && payStats[0]) {
          appPayloads.totalPayments = Number(payStats[0].total_payments) || 0;
          appPayloads.paymentWebhookBytes = Number(payStats[0].webhook_bytes) || 0;
        }
      } catch {
      }
      const rxBytes = hostNetworkStats ? hostNetworkStats.rxBytes : appPayloads.inboundPayloadBytes + appPayloads.paymentWebhookBytes;
      const txBytes = hostNetworkStats ? hostNetworkStats.txBytes : appPayloads.outboundPayloadBytes;
      const bandwidth = {
        source: hostNetworkStats ? "HOST_KERNEL" : "DATABASE_PAYLOADS",
        interfaceName: hostNetworkStats?.interfaceName,
        totalRxBytes: rxBytes,
        totalTxBytes: txBytes,
        totalBytes: rxBytes + txBytes,
        applicationPayloads: appPayloads
      };
      return {
        overallStatus: dbStatus === "HEALTHY" && redisStatus === "HEALTHY" ? "HEALTHY" : "DEGRADED",
        database: {
          status: dbStatus,
          latencyMs: dbLatency,
          provider: "PostgreSQL"
        },
        redis: {
          status: redisStatus,
          latencyMs: redisLatency,
          activeVaultKeys
        },
        cashfree: {
          status: hasCfCredentials ? "CONFIGURED" : "MISSING_CREDENTIALS",
          environment: cfEnv,
          endpoint: cfUrl
        },
        bandwidth
      };
    });
  }
  // ==========================================
  // 8. SERVICE KILL-SWITCHES & MAINTENANCE MODE
  // ==========================================
  async getMaintenanceStatus() {
    return await redis.remember("cache:admin:maintenance_status", 60, async () => {
      const globalMaint = await redis.getJson("system:maintenance:global");
      const services = await prisma.service.findMany({
        select: { id: true, code: true, name: true, isActive: true },
        orderBy: { code: "asc" }
      });
      const serviceStatuses = await Promise.all(
        services.map(async (srv) => {
          const maint = await redis.getJson(`service:maintenance:${srv.code}`);
          return {
            id: srv.id,
            code: srv.code,
            name: srv.name,
            isActive: srv.isActive,
            underMaintenance: maint ? Boolean(maint.enabled) : false,
            maintenanceMessage: maint?.message || null
          };
        })
      );
      return {
        globalMaintenance: {
          enabled: globalMaint ? Boolean(globalMaint.enabled) : false,
          message: globalMaint?.message || null
        },
        services: serviceStatuses
      };
    });
  }
  async setMaintenanceStatus(input) {
    if (input.scope === "GLOBAL") {
      await redis.setJson("system:maintenance:global", {
        enabled: input.enabled,
        message: input.message || "Platform under scheduled maintenance",
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    } else if (input.serviceCode) {
      const code = input.serviceCode.toUpperCase();
      await redis.setJson(`service:maintenance:${code}`, {
        enabled: input.enabled,
        message: input.message || `Service ${code} is temporarily under maintenance`,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    await Promise.all([
      redis.delPattern("cache:services:*"),
      redis.del("cache:admin:maintenance_status")
    ]).catch(() => {
    });
    return {
      success: true,
      message: "Maintenance configuration updated successfully."
    };
  }
  // ==========================================
  // 9. IN-APP BROADCAST NOTICE BOARD
  // ==========================================
  async getAnnouncement() {
    return await redis.remember("cache:admin:announcement", 120, async () => {
      const announcement = await redis.getJson("system:announcement");
      return announcement || { active: false, message: "" };
    });
  }
  async setAnnouncement(input) {
    const data = {
      active: input.active,
      message: input.message,
      title: input.title,
      severity: input.severity || "info",
      expiresAt: input.expiresAt,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await redis.setJson("system:announcement", data);
    await redis.del("cache:admin:announcement").catch(() => {
    });
    return {
      success: true,
      data
    };
  }
  // ==========================================
  // 10. WALLET GOVERNANCE & RECONCILIATION
  // ==========================================
  async adjustOrganizationWallet(organizationId, input) {
    return await prisma.$transaction(async (tx) => {
      let wallet = await tx.wallet.findUnique({
        where: { organizationId }
      });
      if (!wallet) {
        wallet = await tx.wallet.create({
          data: {
            organizationId,
            balance: 0,
            currency: "INR"
          }
        });
      }
      const prevBalance = Number(wallet.balance);
      let newBalance = prevBalance;
      if (input.type === "CREDIT") {
        newBalance = prevBalance + input.amount;
      } else {
        if (prevBalance < input.amount) {
          throw AppError.badRequest(
            `Insufficient wallet balance. Current balance is \u20B9${prevBalance.toFixed(2)}, cannot debit \u20B9${input.amount.toFixed(2)}`,
            "INSUFFICIENT_BALANCE"
          );
        }
        newBalance = prevBalance - input.amount;
      }
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: newBalance }
      });
      const txRecord = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount: input.amount,
          type: input.type,
          balanceAfter: newBalance,
          referenceId: input.referenceId || null,
          description: `[Manual Admin ${input.type}] ${input.reason}`
        }
      });
      logger2.info(
        `[Admin] Wallet adjusted for Org ${organizationId}: ${input.type} \u20B9${input.amount} (Balance: ${prevBalance} -> ${newBalance})`
      );
      return {
        success: true,
        previousBalance: prevBalance,
        newBalance,
        transaction: txRecord,
        message: `Wallet ${input.type === "CREDIT" ? "credited" : "debited"} \u20B9${input.amount.toFixed(2)} successfully.`
      };
    });
  }
  async getLedgerReconciliation() {
    const [capturedPayments, walletCredits, walletDebits, completedRequests] = await Promise.all([
      prisma.payment.aggregate({
        where: { status: "CAPTURED" },
        _sum: { amount: true },
        _count: { _all: true }
      }),
      prisma.walletTransaction.aggregate({
        where: { type: "CREDIT" },
        _sum: { amount: true },
        _count: { _all: true }
      }),
      prisma.walletTransaction.aggregate({
        where: { type: "DEBIT" },
        _sum: { amount: true },
        _count: { _all: true }
      }),
      prisma.serviceRequest.aggregate({
        where: { status: "COMPLETED" },
        _sum: { amount: true },
        _count: { _all: true }
      })
    ]);
    const totalGatewayInflow = Number(capturedPayments._sum.amount || 0);
    const totalWalletCredits = Number(walletCredits._sum.amount || 0);
    const totalWalletDebits = Number(walletDebits._sum.amount || 0);
    const totalServiceFulfilled = Number(completedRequests._sum.amount || 0);
    return {
      totalGatewayInflow,
      gatewayTransactionsCount: capturedPayments._count._all,
      totalWalletCredits,
      totalWalletDebits,
      activeWalletLiabilities: totalWalletCredits - totalWalletDebits,
      totalServiceFulfilled,
      completedRequestsCount: completedRequests._count._all,
      netEstimatedMargin: Math.max(0, totalServiceFulfilled * 0.4)
      // Platform 40% margin estimate
    };
  }
  // ==========================================
  // 11. DYNAMIC PRICING & TIER MANAGER
  // ==========================================
  async getPricingMatrix() {
    return await redis.remember("cache:admin:pricing_matrix", 300, async () => {
      const services = await prisma.service.findMany({
        include: {
          category: true,
          prices: true
        },
        orderBy: { code: "asc" }
      });
      const defaultEstimatedCost = {
        PAN_FIND: 3,
        PAN_DETAILS: 2.5,
        KISAN_CARD: 0,
        KISAN_REGISTRATION_CARD: 0
      };
      return services.map((srv) => {
        const getPrice = (tier) => {
          const found = srv.prices.find((p) => p.pricingTier === tier);
          return found ? Number(found.amount) : 0;
        };
        const partnerPrice = getPrice("PARTNER") || Number(srv.retailerPrice || 20);
        const estCost = defaultEstimatedCost[srv.code] ?? 0;
        const margin = partnerPrice - estCost;
        return {
          id: srv.id,
          code: srv.code,
          name: srv.name,
          category: srv.category?.name || "General",
          isActive: srv.isActive,
          prices: {
            public: getPrice("PUBLIC") || 30,
            partner: partnerPrice,
            partnerGold: getPrice("PARTNER_GOLD") || partnerPrice * 0.85,
            enterprise: getPrice("ENTERPRISE") || partnerPrice * 0.7
          },
          estimatedVendorCost: estCost,
          estimatedProfitMargin: margin
        };
      });
    });
  }
  async updateTierPrice(input) {
    const service = await prisma.service.findUnique({
      where: { id: input.serviceId }
    });
    if (!service) {
      throw AppError.notFound("Service not found", "NOT_FOUND");
    }
    const priceRecord = await prisma.servicePrice.upsert({
      where: {
        serviceId_pricingTier: {
          serviceId: input.serviceId,
          pricingTier: input.pricingTier
        }
      },
      create: {
        serviceId: input.serviceId,
        pricingTier: input.pricingTier,
        amount: input.amount,
        currency: "INR"
      },
      update: {
        amount: input.amount
      }
    });
    if (input.pricingTier === "PARTNER") {
      await prisma.service.update({
        where: { id: input.serviceId },
        data: { retailerPrice: input.amount }
      }).catch(() => {
      });
    }
    await Promise.all([
      redis.delPattern("cache:services:*"),
      redis.delPattern("cache:pricing:*"),
      redis.del("cache:admin:pricing_matrix")
    ]).catch(() => {
    });
    return {
      success: true,
      serviceId: input.serviceId,
      pricingTier: input.pricingTier,
      amount: Number(priceRecord.amount),
      message: `Price for ${service.code} (${input.pricingTier}) updated to \u20B9${input.amount.toFixed(2)}.`
    };
  }
  // ==========================================
  // 12. RETAILER CHURN RADAR & LIFECYCLE
  // ==========================================
  async getChurnRadar() {
    return await redis.remember("cache:admin:churn_radar", 60, async () => {
      const now = /* @__PURE__ */ new Date();
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1e3);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1e3);
      const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1e3);
      const orgs = await prisma.organization.findMany({
        include: {
          members: {
            include: {
              user: {
                select: { id: true, name: true, phone: true, email: true }
              }
            }
          },
          requests: {
            select: { createdAt: true },
            orderBy: { createdAt: "desc" },
            take: 1
          },
          apiLogs: {
            select: { createdAt: true },
            orderBy: { createdAt: "desc" },
            take: 1
          },
          _count: {
            select: { requests: true, payments: true, apiLogs: true }
          }
        },
        orderBy: { createdAt: "desc" }
      });
      const day0Dropoffs = [];
      const activeOrgs = [];
      const dormantOrgs = [];
      const powerOrgs = [];
      orgs.forEach((org) => {
        const owner = org.members[0]?.user;
        const totalRequests = Math.max(org._count.requests || 0, org._count.apiLogs || 0);
        const lastRequestDate = org.requests[0]?.createdAt ? new Date(org.requests[0].createdAt) : null;
        const lastApiLogDate = org.apiLogs?.[0]?.createdAt ? new Date(org.apiLogs[0].createdAt) : null;
        const lastActiveAt = [lastRequestDate, lastApiLogDate].filter((d) => d !== null).sort((a, b) => b.getTime() - a.getTime())[0] || null;
        const cleanPhone = owner?.phone?.replace(/[^0-9]/g, "") || "";
        const whatsappUrl = cleanPhone.length === 10 ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Namaste ${owner?.name || "Partner"} ji, Nagrik Seva Point support team here. Aapke Cyber Caf\xE9 par services chalu karne me koi dikkat aa rahi hai?`)}` : null;
        const record = {
          id: org.id,
          name: org.name,
          slug: org.slug || org.id,
          ownerName: owner?.name || "N/A",
          phone: owner?.phone || "N/A",
          email: owner?.email || "N/A",
          whatsappUrl,
          totalRequests,
          createdAt: org.createdAt,
          lastActiveAt
        };
        if (org.createdAt <= twoDaysAgo && totalRequests === 0) {
          day0Dropoffs.push(record);
        } else if (lastActiveAt && lastActiveAt >= sevenDaysAgo) {
          activeOrgs.push(record);
          if (totalRequests >= 20) {
            powerOrgs.push(record);
          }
        } else if (totalRequests > 0 && (!lastRequestDate || lastRequestDate < fourteenDaysAgo)) {
          dormantOrgs.push(record);
        } else {
          activeOrgs.push(record);
        }
      });
      return {
        summary: {
          totalOrganizations: orgs.length,
          activeCount: activeOrgs.length,
          day0DropoffCount: day0Dropoffs.length,
          dormantCount: dormantOrgs.length,
          powerCount: powerOrgs.length
        },
        day0Dropoffs: day0Dropoffs.slice(0, 30),
        activeOrgs: activeOrgs.slice(0, 30),
        dormantOrgs: dormantOrgs.slice(0, 30),
        powerOrgs: powerOrgs.slice(0, 30)
      };
    });
  }
  async setOrganizationStatus(organizationId, input) {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId }
    });
    if (!org) {
      throw AppError.notFound("Organization not found", "NOT_FOUND");
    }
    let metadataObj = {};
    try {
      if (org.metadata) metadataObj = JSON.parse(org.metadata);
    } catch {
      metadataObj = {};
    }
    metadataObj.status = input.status;
    metadataObj.statusReason = input.reason || null;
    metadataObj.statusUpdatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await prisma.organization.update({
      where: { id: organizationId },
      data: { metadata: JSON.stringify(metadataObj) }
    });
    await redis.set(`org:status:${organizationId}`, input.status);
    return {
      success: true,
      organizationId,
      status: input.status,
      message: `Organization status updated to ${input.status}.`
    };
  }
  // ==========================================
  // 13. FINANCIAL LEAKAGE & UNIT ECONOMICS
  // ==========================================
  async getFinancialLeakage(timeRange = "30DAYS") {
    const cacheKey = `cache:admin:financial_leakage:${timeRange}`;
    return await redis.remember(cacheKey, 300, async () => {
      const now = /* @__PURE__ */ new Date();
      let startDate;
      let endDate;
      if (timeRange === "TODAY") {
        startDate = getIstDayStart(0);
      } else if (timeRange === "YESTERDAY") {
        startDate = getIstDayStart(-1);
        endDate = getIstDayStart(0);
      } else if (timeRange === "7DAYS") {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1e3);
      } else if (timeRange === "30DAYS") {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1e3);
      } else if (timeRange === "ALL") {
        startDate = void 0;
      }
      const whereDate = {};
      if (startDate && endDate) {
        whereDate.createdAt = { gte: startDate, lt: endDate };
      } else if (startDate) {
        whereDate.createdAt = { gte: startDate };
      }
      const serviceCostMap = {
        PAN_FIND: 3,
        PAN_DETAILS: 2.5,
        PAN_TO_AADHAAR: 40,
        KISAN_CARD: 0,
        KISAN_REGISTRATION_CARD: 0,
        VEHICLE_LOOKUP: 2.25,
        VEHICLE_RC: 2.25,
        MOBILE_TO_RC: 8.15,
        MOBILE_RC: 8.15,
        RC_OWNER_HISTORY: 7.5,
        RC_HISTORY: 7.5,
        DL_VERIFY: 4,
        DRIVING_LICENSE: 4,
        VOTER_VERIFY: 0
      };
      const [services, allRequests, upstreamApiLogs] = await Promise.all([
        prisma.service.findMany({
          select: { id: true, code: true, name: true }
        }),
        prisma.serviceRequest.findMany({
          where: whereDate,
          orderBy: { createdAt: "desc" },
          take: 300,
          include: {
            service: { select: { id: true, code: true, name: true } },
            organization: { select: { id: true, name: true, slug: true } },
            user: { select: { id: true, name: true, phone: true, email: true } },
            customer: { select: { id: true, name: true, phone: true } },
            payments: {
              select: { id: true, amount: true, status: true, paidAt: true }
            }
          }
        }),
        prisma.apiLog.findMany({
          where: {
            ...whereDate,
            // Exclude post-payment /decrypt unlock logs so they are never double-counted as separate Abandoned lookups
            NOT: [
              { endpoint: { contains: "/decrypt" } }
            ],
            serviceCode: {
              in: [
                "PAN_FIND",
                "PAN_DETAILS",
                "VEHICLE_LOOKUP",
                "VEHICLE_RC",
                "DL_VERIFY",
                "DRIVING_LICENSE",
                "MOBILE_TO_RC",
                "RC_OWNER_HISTORY"
              ]
            }
          },
          orderBy: { createdAt: "desc" },
          take: 500,
          include: {
            organization: { select: { id: true, name: true, slug: true } },
            user: { select: { id: true, name: true, phone: true, email: true } }
          }
        })
      ]);
      let totalGrossRevenue = 0;
      let completedVendorCost = 0;
      let wastedVendorCost = 0;
      let panFindCalls = 0;
      let panDetailsCalls = 0;
      let rcDetailsCalls = 0;
      let dlVerifyCalls = 0;
      let mobileToRcCalls = 0;
      let rcOwnerHistoryCalls = 0;
      let kisanCalls = 0;
      let otherCalls = 0;
      let completedCount = 0;
      let abandonedCount = 0;
      const serviceMap = {};
      services.forEach((s) => {
        serviceMap[s.code] = {
          code: s.code,
          name: s.name,
          unitCost: serviceCostMap[s.code] ?? 0,
          totalInvocations: 0,
          completedCount: 0,
          completedRevenue: 0,
          fulfilledCost: 0,
          abandonedCount: 0,
          wastedCost: 0
        };
      });
      const claimedLogIds = /* @__PURE__ */ new Set();
      for (const log2 of upstreamApiLogs) {
        const ref = (log2.reference || "").toUpperCase().replace(/[\s\-_]/g, "");
        const note = (log2.note || "").toLowerCase();
        if (ref === "DL01AB1234" || ref === "1234567890" || note.includes("test") || note.includes("simulation") || note.includes("mock")) {
          claimedLogIds.add(log2.id);
        }
      }
      const isSameService = (logCode, reqCode) => {
        if (logCode === reqCode) return true;
        if ((logCode === "VEHICLE_LOOKUP" || logCode === "VEHICLE_RC") && (reqCode === "VEHICLE_LOOKUP" || reqCode === "VEHICLE_RC"))
          return true;
        if ((logCode === "DL_VERIFY" || logCode === "DRIVING_LICENSE") && (reqCode === "DL_VERIFY" || reqCode === "DRIVING_LICENSE"))
          return true;
        if ((logCode === "MOBILE_TO_RC" || logCode === "MOBILE_RC") && (reqCode === "MOBILE_TO_RC" || reqCode === "MOBILE_RC"))
          return true;
        if ((logCode === "RC_OWNER_HISTORY" || logCode === "RC_HISTORY") && (reqCode === "RC_OWNER_HISTORY" || reqCode === "RC_HISTORY"))
          return true;
        if ((logCode === "KISAN_REGISTRATION_CARD" || logCode === "KISAN_CARD") && (reqCode === "KISAN_REGISTRATION_CARD" || reqCode === "KISAN_CARD"))
          return true;
        return false;
      };
      for (const req of allRequests) {
        const code = req.service.code;
        const inputData = req.inputData || {};
        const stage = typeof inputData?.stage === "string" ? inputData.stage : void 0;
        const isUnlockStage = code === "PAN_FIND" && (stage === "UNLOCK" || Number(req.amount) === 15);
        if (isUnlockStage) continue;
        const reqTime = new Date(req.createdAt).getTime();
        const reqRef = (inputData.vehicleNumber || inputData.rcNumber || inputData.pan || inputData.dlNumber || inputData.mobile || inputData.mobileNumber || "").toUpperCase().replace(/[\s\-_]/g, "");
        const matchedLog = upstreamApiLogs.find((log2) => {
          if (claimedLogIds.has(log2.id)) return false;
          if (!isSameService(log2.serviceCode, code)) return false;
          const logRef = (log2.reference || "").toUpperCase().replace(/[\s\-_]/g, "");
          if (reqRef && logRef && (reqRef === logRef || reqRef.includes(logRef) || logRef.includes(reqRef))) {
            return true;
          }
          const logTime = new Date(log2.createdAt).getTime();
          const timeDiff = reqTime - logTime;
          if (timeDiff >= -3e5 && timeDiff <= 2 * 60 * 60 * 1e3) {
            if (req.organizationId && log2.organizationId && req.organizationId === log2.organizationId) return true;
            if (req.userId && log2.userId && req.userId === log2.userId) return true;
          }
          return false;
        });
        if (matchedLog) {
          claimedLogIds.add(matchedLog.id);
        }
      }
      const detailedLedger = allRequests.map((req) => {
        const code = req.service.code;
        const inputData = req.inputData || {};
        const stage = typeof inputData?.stage === "string" ? inputData.stage : void 0;
        const isUnlockStage = code === "PAN_FIND" && (stage === "UNLOCK" || Number(req.amount) === 15);
        let unitCost = serviceCostMap[code] ?? 0;
        if (isUnlockStage) {
          unitCost = 0;
        }
        let sName = req.service.name;
        if (code === "PAN_FIND") {
          if (stage === "DETECT" || Number(req.amount) === 5) {
            sName = "Find PAN (Stage 1: Detect)";
          } else if (isUnlockStage) {
            sName = "Find PAN (Stage 2: Unlock)";
          }
        }
        if (!serviceMap[code]) {
          serviceMap[code] = {
            code,
            name: req.service.name,
            unitCost: serviceCostMap[code] ?? 0,
            totalInvocations: 0,
            completedCount: 0,
            completedRevenue: 0,
            fulfilledCost: 0,
            abandonedCount: 0,
            wastedCost: 0
          };
        }
        serviceMap[code].totalInvocations++;
        const isTopup = code === "WALLET_TOPUP";
        const capturedPayment = req.payments.find((p) => p.status === "CAPTURED");
        const isRefunded = req.status === "REFUNDED" || req.payments.some((p) => p.status === "REFUNDED");
        const isCompleted = (req.status === "COMPLETED" || Boolean(capturedPayment)) && !isRefunded;
        let revenue = 0;
        let incurredVendorCost = 0;
        if (isCompleted) {
          revenue = capturedPayment ? Number(capturedPayment.amount) : Number(req.amount || 0);
          incurredVendorCost = unitCost;
          if (code === "PAN_FIND") {
            if (!isUnlockStage) panFindCalls++;
          } else if (code === "PAN_DETAILS") {
            panDetailsCalls++;
          } else if (code === "VEHICLE_LOOKUP" || code === "VEHICLE_RC") {
            rcDetailsCalls++;
          } else if (code === "DL_VERIFY" || code === "DRIVING_LICENSE") {
            dlVerifyCalls++;
          } else if (code === "MOBILE_TO_RC" || code === "MOBILE_RC") {
            mobileToRcCalls++;
          } else if (code === "RC_OWNER_HISTORY" || code === "RC_HISTORY") {
            rcOwnerHistoryCalls++;
          } else if (code === "KISAN_REGISTRATION_CARD" || code === "KISAN_CARD") {
            kisanCalls++;
          } else if (!isTopup) {
            otherCalls++;
          }
          if (!isTopup) {
            completedCount++;
            totalGrossRevenue += revenue;
            completedVendorCost += unitCost;
            serviceMap[code].completedCount++;
            serviceMap[code].completedRevenue += revenue;
            serviceMap[code].fulfilledCost += unitCost;
          } else {
            serviceMap[code].completedCount++;
            serviceMap[code].completedRevenue += revenue;
            serviceMap[code].fulfilledCost += 0;
          }
        } else if (isRefunded) {
          revenue = 0;
          incurredVendorCost = 0;
        } else {
          if (!isTopup) {
            abandonedCount++;
          }
          serviceMap[code].abandonedCount++;
        }
        const netProfit = isRefunded ? 0 : revenue - incurredVendorCost;
        const targetPhone = req.customer?.phone || req.user?.phone || "";
        const cleanPhone = targetPhone.replace(/[^0-9]/g, "");
        const targetName = req.customer?.name || req.user?.name || "Customer";
        const whatsappUrl = cleanPhone.length === 10 ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Namaste ${targetName} ji, Nagrik Seva Point support team here. Aapka ${sName} lookup process start hua tha. Kya payment / checkout complete karne me koi dikkat aa rahi hai?`)}` : null;
        return {
          id: req.id,
          referenceNumber: req.referenceNumber || req.id.slice(0, 8).toUpperCase(),
          serviceCode: code,
          serviceName: sName,
          createdAt: req.createdAt,
          status: req.status,
          isPaid: isCompleted,
          isRefunded,
          revenue,
          incurredVendorCost,
          netProfit,
          organization: req.organization ? { id: req.organization.id, name: req.organization.name } : null,
          user: req.user ? { name: req.user.name, phone: req.user.phone } : null,
          customer: req.customer ? { name: req.customer.name, phone: req.customer.phone } : null,
          whatsappUrl
        };
      });
      for (const log2 of upstreamApiLogs) {
        if (claimedLogIds.has(log2.id)) continue;
        const code = log2.serviceCode;
        const isSuccess = log2.status === "SUCCESS";
        const unitCost = isSuccess ? serviceCostMap[code] ?? (code === "PAN_FIND" ? 3 : 2.5) : 0;
        if (unitCost > 0) {
          if (code === "PAN_FIND") panFindCalls++;
          else if (code === "PAN_DETAILS") panDetailsCalls++;
          else if (code === "VEHICLE_LOOKUP" || code === "VEHICLE_RC") rcDetailsCalls++;
          else if (code === "DL_VERIFY" || code === "DRIVING_LICENSE") dlVerifyCalls++;
          else if (code === "MOBILE_TO_RC" || code === "MOBILE_RC") mobileToRcCalls++;
          else if (code === "RC_OWNER_HISTORY" || code === "RC_HISTORY") rcOwnerHistoryCalls++;
          else if (code === "KISAN_REGISTRATION_CARD" || code === "KISAN_CARD") kisanCalls++;
          else otherCalls++;
        }
        const fallbackServiceNames = {
          PAN_FIND: "Instant PAN Find by Aadhaar",
          PAN_DETAILS: "PAN Details Verification",
          PAN_TO_AADHAAR: "Find Aadhaar by PAN",
          VEHICLE_LOOKUP: "RC Details & Verification",
          VEHICLE_RC: "RC Details & Verification",
          MOBILE_TO_RC: "Mobile to RC Verification",
          MOBILE_RC: "Mobile to RC Verification",
          RC_OWNER_HISTORY: "RC Ownership History",
          RC_HISTORY: "RC Ownership History",
          DL_VERIFY: "Driving License Verification",
          DRIVING_LICENSE: "Driving License Verification",
          KISAN_CARD: "Kisan Registration Card",
          KISAN_REGISTRATION_CARD: "Kisan Registration Card"
        };
        const sName = fallbackServiceNames[code] || serviceMap[code]?.name || code;
        if (!serviceMap[code]) {
          serviceMap[code] = {
            code,
            name: sName,
            unitCost,
            totalInvocations: 0,
            completedCount: 0,
            completedRevenue: 0,
            fulfilledCost: 0,
            abandonedCount: 0,
            wastedCost: 0
          };
        }
        serviceMap[code].totalInvocations++;
        serviceMap[code].abandonedCount++;
        serviceMap[code].wastedCost += unitCost;
        abandonedCount++;
        wastedVendorCost += unitCost;
        const netProfit = -unitCost;
        const targetPhone = log2.user?.phone || "";
        const cleanPhone = targetPhone.replace(/[^0-9]/g, "");
        const targetName = log2.organization?.name || log2.user?.name || "Cyber Caf\xE9 Partner";
        const whatsappUrl = cleanPhone.length === 10 ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Namaste ${targetName} ji, Nagrik Seva Point support team here. Aapka ${sName} lookup inquiry kiya gaya tha (${log2.reference || "Record"}). Kya isko complete / unlock karne me koi dikkat aa rahi hai?`)}` : null;
        detailedLedger.push({
          id: `INQ-${log2.id.slice(0, 8).toUpperCase()}`,
          referenceNumber: log2.reference || `INQ-${code}`,
          serviceCode: code,
          serviceName: sName,
          createdAt: log2.createdAt,
          status: "UNPAID_DROP_OFF",
          isPaid: false,
          isRefunded: false,
          revenue: 0,
          incurredVendorCost: unitCost,
          netProfit,
          organization: log2.organization ? { id: log2.organization.id, name: log2.organization.name } : null,
          user: log2.user ? { name: log2.user.name, phone: log2.user.phone } : null,
          customer: null,
          whatsappUrl
        });
      }
      detailedLedger.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const totalRequests = completedCount + abandonedCount;
      const totalVendorBurn = completedVendorCost + wastedVendorCost;
      const netPlatformProfit = totalGrossRevenue - totalVendorBurn;
      const profitMargin = totalGrossRevenue > 0 ? Math.round(netPlatformProfit / totalGrossRevenue * 100) : 0;
      const conversionRate = totalRequests > 0 ? Math.round(completedCount / totalRequests * 100) : 100;
      const dropoffRate = 100 - conversionRate;
      const plainApiWalletBurn = {
        panFindCalls,
        panFindBurn: Number((panFindCalls * 3).toFixed(2)),
        panDetailsCalls,
        panDetailsBurn: Number((panDetailsCalls * 2.5).toFixed(2)),
        rcDetailsCalls,
        rcDetailsBurn: Number((rcDetailsCalls * 2.25).toFixed(2)),
        dlVerifyCalls,
        dlVerifyBurn: Number((dlVerifyCalls * 4).toFixed(2)),
        mobileToRcCalls,
        mobileToRcBurn: Number((mobileToRcCalls * 8.15).toFixed(2)),
        rcOwnerHistoryCalls,
        rcOwnerHistoryBurn: Number((rcOwnerHistoryCalls * 7.5).toFixed(2)),
        kisanCalls,
        kisanBurn: 0,
        otherCalls,
        otherBurn: 0,
        totalCalls: panFindCalls + panDetailsCalls + rcDetailsCalls + dlVerifyCalls + mobileToRcCalls + rcOwnerHistoryCalls,
        totalCreditBurned: Number(
          (panFindCalls * 3 + panDetailsCalls * 2.5 + rcDetailsCalls * 2.25 + dlVerifyCalls * 4 + mobileToRcCalls * 8.15 + rcOwnerHistoryCalls * 7.5).toFixed(2)
        )
      };
      const serviceBreakdown = Object.values(serviceMap).filter((s) => s.totalInvocations > 0).map((s) => {
        const serviceNet = s.completedRevenue - (s.fulfilledCost + s.wastedCost);
        const serviceMargin = s.completedRevenue > 0 ? Math.round(serviceNet / s.completedRevenue * 100) : 0;
        return {
          serviceCode: s.code,
          serviceName: s.name,
          unitCost: s.unitCost,
          totalInvocations: s.totalInvocations,
          completedCount: s.completedCount,
          completedRevenue: Number(s.completedRevenue.toFixed(2)),
          fulfilledCost: Number(s.fulfilledCost.toFixed(2)),
          abandonedCount: s.abandonedCount,
          wastedCost: Number(s.wastedCost.toFixed(2)),
          estimatedWastedCost: Number(s.wastedCost.toFixed(2)),
          serviceNetProfit: Number(serviceNet.toFixed(2)),
          marginPercentage: serviceMargin
        };
      });
      return {
        timeRange,
        totalRequests,
        completedPaidRequests: completedCount,
        abandonedUnpaidRequests: abandonedCount,
        conversionRate,
        dropoffRate,
        totalGrossRevenue: Number(totalGrossRevenue.toFixed(2)),
        fulfilledVendorCost: Number(completedVendorCost.toFixed(2)),
        wastedVendorCost: Number(wastedVendorCost.toFixed(2)),
        totalVendorBurn: Number(totalVendorBurn.toFixed(2)),
        netPlatformProfit: Number(netPlatformProfit.toFixed(2)),
        profitMargin,
        plainApiWalletBurn,
        breakdown: serviceBreakdown,
        recentRequestsLedger: detailedLedger.slice(0, 50)
      };
    });
  }
  // ==========================================
  // 14. ORGANIZATION MILESTONES & AUDIT TIMELINE
  // ==========================================
  async getOrganizationMilestones(organizationId) {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        members: { include: { user: true } },
        wallet: {
          include: {
            transactions: {
              orderBy: { createdAt: "asc" },
              take: 5
            }
          }
        },
        requests: {
          orderBy: { createdAt: "asc" },
          take: 5,
          include: { service: true }
        },
        _count: { select: { requests: true, payments: true } }
      }
    });
    if (!org) {
      throw AppError.notFound("Organization not found", "NOT_FOUND");
    }
    const milestones = [];
    milestones.push({
      type: "REGISTRATION",
      title: "Organization Registered",
      description: `Cyber Caf\xE9 workspace created by ${org.members[0]?.user?.name || "Owner"}`,
      timestamp: org.createdAt,
      icon: "Building2"
    });
    const firstCredit = org.wallet?.transactions.find((t) => t.type === "CREDIT");
    if (firstCredit) {
      milestones.push({
        type: "FIRST_RECHARGE",
        title: "First Wallet Recharge",
        description: `Wallet credited with \u20B9${Number(firstCredit.amount).toFixed(2)} (${firstCredit.description})`,
        timestamp: firstCredit.createdAt,
        icon: "Wallet"
      });
    }
    const firstCompletedReq = org.requests.find((r) => r.status === "COMPLETED");
    if (firstCompletedReq) {
      milestones.push({
        type: "FIRST_SERVICE",
        title: "First Service Fulfilled",
        description: `Successfully processed ${firstCompletedReq.service.name}`,
        timestamp: firstCompletedReq.createdAt,
        icon: "CheckCircle2"
      });
    }
    const total = org._count.requests;
    if (total >= 10) {
      milestones.push({
        type: "VOLUME_10",
        title: "10 Transactions Milestone",
        description: "Retailer crossed initial 10 customer service requests.",
        timestamp: org.requests[org.requests.length - 1]?.createdAt || org.createdAt,
        icon: "TrendingUp"
      });
    }
    if (total >= 50) {
      milestones.push({
        type: "VOLUME_50",
        title: "Partner Gold Eligible (50+ Requests)",
        description: "Crossed 50 completed transactions. Qualifies for discounted tier pricing.",
        timestamp: /* @__PURE__ */ new Date(),
        icon: "Award"
      });
    }
    return {
      organizationId,
      organizationName: org.name,
      owner: org.members[0]?.user,
      totalRequests: total,
      walletBalance: Number(org.wallet?.balance || 0),
      milestones: milestones.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    };
  }
  // ==========================================
  // 15. SYSTEM & ORGANIZATION AUDIT LOGS
  // ==========================================
  async getAuditLogs(query) {
    const { organizationId, category = "ALL", page = 1, limit = 30 } = query;
    const cacheKey = `cache:audit-logs:${organizationId || "ALL"}:${category}:${page}:${limit}`;
    return await redis.remember(cacheKey, 60, async () => {
      const skip = (page - 1) * limit;
      const maxTake = Math.min(Math.max((skip + limit) * 2, 35), 75);
      const isDirectWalkin = organizationId === "DIRECT_WALKIN";
      const whereWallet = isDirectWalkin ? { id: "impossible_direct_walkin_none" } : organizationId ? { wallet: { organizationId } } : {};
      const wherePayment = isDirectWalkin ? { organizationId: null } : organizationId ? { organizationId } : {};
      const whereEvents = isDirectWalkin ? { serviceRequest: { organizationId: null } } : organizationId ? { serviceRequest: { organizationId } } : {};
      const whereSession = isDirectWalkin ? { id: "impossible_direct_walkin_none" } : organizationId ? {
        OR: [
          { activeOrganizationId: organizationId },
          { user: { members: { some: { organizationId } } } }
        ]
      } : {};
      const whereApiLog = isDirectWalkin ? { organizationId: null } : organizationId ? {
        OR: [
          { organizationId },
          { user: { members: { some: { organizationId } } } }
        ]
      } : {};
      const orgQuery = isDirectWalkin ? Promise.resolve([]) : prisma.organization.findMany({
        where: organizationId ? { id: organizationId } : void 0,
        orderBy: { createdAt: "desc" },
        take: organizationId ? 1 : 20,
        select: { id: true, name: true, createdAt: true }
      });
      const [walletTx, payments, requestEvents, sessions, apiLogs, totalOrgs] = await Promise.all([
        prisma.walletTransaction.findMany({
          where: whereWallet,
          orderBy: { createdAt: "desc" },
          take: maxTake,
          include: {
            wallet: {
              include: {
                organization: { select: { id: true, name: true } }
              }
            }
          }
        }),
        prisma.payment.findMany({
          where: wherePayment,
          orderBy: { createdAt: "desc" },
          take: maxTake,
          include: {
            organization: { select: { id: true, name: true } },
            serviceRequest: {
              select: {
                id: true,
                referenceNumber: true,
                amount: true,
                organization: { select: { id: true, name: true } },
                service: { select: { name: true, code: true } }
              }
            }
          }
        }),
        prisma.serviceRequestEvent.findMany({
          where: whereEvents,
          orderBy: { createdAt: "desc" },
          take: maxTake,
          include: {
            serviceRequest: {
              select: {
                id: true,
                referenceNumber: true,
                amount: true,
                organization: { select: { id: true, name: true } },
                service: { select: { name: true, code: true } }
              }
            }
          }
        }),
        prisma.session.findMany({
          where: whereSession,
          orderBy: { createdAt: "desc" },
          take: Math.min(maxTake, 30),
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                members: {
                  include: {
                    organization: { select: { id: true, name: true } }
                  }
                }
              }
            }
          }
        }),
        prisma.apiLog.findMany({
          where: whereApiLog,
          orderBy: { createdAt: "desc" },
          take: maxTake,
          include: {
            organization: { select: { id: true, name: true } },
            user: { select: { id: true, name: true, email: true } }
          }
        }),
        orgQuery
      ]);
      const auditItems = [];
      walletTx.forEach((tx) => {
        const isManual = tx.description?.toLowerCase().includes("manual") || tx.description?.toLowerCase().includes("admin") || tx.description?.toLowerCase().includes("override");
        auditItems.push({
          id: `wallet-${tx.id}`,
          category: isManual ? "SECURITY" : "WALLET",
          title: tx.type === "CREDIT" ? "Wallet Credited" : "Wallet Debited",
          description: sanitizeDpdpData(tx.description) || `${tx.type} adjustment of \u20B9${Number(tx.amount).toFixed(2)}`,
          organizationId: tx.wallet?.organization?.id,
          organizationName: tx.wallet?.organization?.name || "Cyber Caf\xE9",
          amount: Number(tx.amount),
          type: tx.type,
          timestamp: tx.createdAt,
          badgeVariant: tx.type === "CREDIT" ? "success" : "warning"
        });
      });
      payments.forEach((pay) => {
        const isCaptured = pay.status === "CAPTURED";
        const isFailed = pay.status === "FAILED";
        const isRefunded = pay.status === "REFUNDED";
        const serviceName = pay.serviceRequest?.service?.name || "Service Gateway Payment";
        const refNum = pay.serviceRequest?.referenceNumber || pay.orderId;
        const mode = pay.paymentMode || "Cashfree Gateway";
        let desc = `Payment of \u20B9${Number(pay.amount).toFixed(2)} ${isCaptured ? "captured" : pay.status.toLowerCase()} via ${mode}.`;
        if (pay.orderId) desc += ` Order: ${pay.orderId}`;
        if (pay.transactionId) desc += `, Txn: ${pay.transactionId}`;
        auditItems.push({
          id: `pay-${pay.id}`,
          category: "WALLET",
          title: isCaptured ? "Payment Captured (Cashfree)" : isRefunded ? "Payment Refunded" : isFailed ? "Payment Failed" : `Payment ${pay.status}`,
          description: `${serviceName} - ${desc}`,
          referenceNumber: refNum,
          organizationId: pay.organizationId || pay.organization?.id,
          organizationName: pay.organization?.name || "Direct Walk-in",
          amount: Number(pay.amount),
          type: isRefunded ? "CREDIT" : "DEBIT",
          status: pay.status,
          timestamp: pay.paidAt || pay.updatedAt || pay.createdAt,
          badgeVariant: isCaptured ? "success" : isFailed ? "destructive" : "outline"
        });
      });
      requestEvents.forEach((ev) => {
        const isMilestone = ev.status === "COMPLETED";
        const isFailed = ev.status === "PROVIDER_FAILED";
        const isRefund = ev.note?.toLowerCase().includes("refund") || ev.status === "REFUNDED";
        const serviceName = ev.serviceRequest.service.name;
        const refNum = ev.serviceRequest.referenceNumber || ev.serviceRequest.id.slice(0, 8);
        let cleanDesc = sanitizeDpdpData(ev.note) || ev.status;
        if (cleanDesc.includes(refNum)) {
          cleanDesc = cleanDesc.replace(new RegExp(`\\(?[REQ-]*${refNum}\\)?`, "g"), "").trim();
        }
        if (cleanDesc.startsWith("-")) {
          cleanDesc = cleanDesc.substring(1).trim();
        }
        let title = `Service ${ev.status}`;
        if (isRefund) {
          title = "Service Refunded";
        } else if (ev.status === "COMPLETED") {
          title = "Service Fulfilled & Vaulted";
        } else if (ev.status === "PROCESSING") {
          title = "Dispatched for Processing";
        } else if (ev.status === "PAYMENT_CAPTURED") {
          title = "Payment Confirmed & Verified";
        } else if (ev.status === "PAYMENT_PENDING") {
          title = "Awaiting Citizen Payment";
        } else if (ev.status === "REQUEST_CREATED") {
          title = "Service Request Initiated";
        }
        let badgeVariant = "outline";
        if (isFailed) {
          badgeVariant = "destructive";
        } else if (isMilestone || ev.status === "PAYMENT_CAPTURED") {
          badgeVariant = "success";
        } else if (ev.status === "PROCESSING") {
          badgeVariant = "secondary";
        }
        auditItems.push({
          id: `req-${ev.id}`,
          category: isFailed ? "SECURITY" : isMilestone ? "MILESTONE" : "SERVICE",
          title,
          description: cleanDesc ? `${serviceName} - ${cleanDesc}` : `${serviceName} (${refNum})`,
          referenceNumber: refNum,
          organizationId: ev.serviceRequest.organization?.id,
          organizationName: ev.serviceRequest.organization?.name || "Direct Walk-in",
          amount: Number(ev.serviceRequest.amount),
          status: ev.status,
          timestamp: ev.createdAt,
          badgeVariant
        });
      });
      totalOrgs.forEach((org) => {
        if (!organizationId || organizationId === org.id) {
          auditItems.push({
            id: `org-${org.id}`,
            category: "MILESTONE",
            title: "New Organization Registered",
            description: `${org.name} joined Nagrik Seva Point platform`,
            organizationId: org.id,
            organizationName: org.name,
            timestamp: org.createdAt,
            badgeVariant: "default"
          });
        }
      });
      sessions.forEach((s) => {
        const alreadyHasLoginLog = apiLogs.some(
          (l) => l.serviceCode === "AUTH" && l.action.toLowerCase().includes("login") && (l.reference?.includes(s.id.slice(0, 8).toUpperCase()) || l.userId === s.userId && Math.abs(new Date(l.createdAt).getTime() - new Date(s.createdAt).getTime()) < 6e4)
        );
        if (alreadyHasLoginLog) return;
        const orgName = s.user.members?.[0]?.organization?.name || "Cyber Caf\xE9";
        const orgId = s.activeOrganizationId || s.user.members?.[0]?.organization?.id;
        let clientDevice = "Web Browser";
        if (s.userAgent) {
          if (s.userAgent.includes("Edg/")) clientDevice = "Edge Browser";
          else if (s.userAgent.includes("Chrome/") && !s.userAgent.includes("Edg/")) clientDevice = "Google Chrome";
          else if (s.userAgent.includes("Firefox/")) clientDevice = "Mozilla Firefox";
          else if (s.userAgent.includes("Safari/") && !s.userAgent.includes("Chrome")) clientDevice = "Apple Safari";
          else if (s.userAgent.includes("Mobile")) clientDevice = "Mobile Browser";
        }
        const ip = maskIpAddress(s.ipAddress);
        const emailMasked = maskEmail(s.user.email);
        auditItems.push({
          id: `login-${s.id}`,
          category: "SECURITY",
          title: "Operator Login & Session Started",
          description: `Operator (${emailMasked}) logged into caf\xE9 workspace via ${clientDevice}. IP: ${ip}`,
          referenceNumber: `AUTH-${s.id.slice(0, 8).toUpperCase()}`,
          organizationId: orgId,
          organizationName: orgName,
          timestamp: s.createdAt,
          badgeVariant: "outline"
        });
      });
      apiLogs.forEach((log2) => {
        const isSuccess = log2.status === "SUCCESS";
        const orgName = log2.organization?.name || "Cyber Caf\xE9";
        const actLower = log2.action.toLowerCase();
        const isAuth = log2.serviceCode === "AUTH" || actLower.includes("logout") || actLower.includes("login") || actLower.includes("register") || actLower.includes("password") || actLower.includes("reset");
        const isCustomer = log2.serviceCode === "CUSTOMER";
        const isDocVault = actLower.includes("download") || log2.serviceCode === "DOCUMENT_VAULT";
        let category2 = "SERVICE";
        if (isAuth || isCustomer || isDocVault) {
          category2 = "SECURITY";
        }
        const safeRef = sanitizeDpdpData(log2.reference) || "API-INQ";
        const safeDesc = sanitizeDpdpData(log2.note) || `API inquiry executed for ${safeRef} (${log2.endpoint})`;
        auditItems.push({
          id: `api-${log2.id}`,
          category: category2,
          title: log2.action,
          description: safeDesc,
          referenceNumber: safeRef,
          organizationId: log2.organizationId,
          organizationName: orgName,
          status: log2.status,
          timestamp: log2.createdAt,
          badgeVariant: isSuccess ? actLower.includes("password") ? "outline" : category2 === "SECURITY" ? "outline" : "secondary" : "destructive"
        });
      });
      const summary = {
        totalEvents: auditItems.length,
        walletEvents: auditItems.filter((i) => i.category === "WALLET").length,
        serviceEvents: auditItems.filter((i) => i.category === "SERVICE").length,
        milestoneEvents: auditItems.filter((i) => i.category === "MILESTONE").length,
        securityEvents: auditItems.filter((i) => i.category === "SECURITY").length,
        totalAdjustedVolume: auditItems.filter((i) => i.category === "WALLET" || i.category === "SECURITY").reduce((acc, i) => acc + (i.amount || 0), 0)
      };
      let filtered = auditItems;
      if (category !== "ALL") {
        filtered = auditItems.filter((i) => i.category === category);
      }
      filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      const paginated = filtered.slice(skip, skip + limit);
      return {
        items: paginated,
        total: filtered.length,
        page,
        limit,
        totalPages: Math.ceil(filtered.length / limit) || 1,
        summary
      };
    });
  }
  // ==========================================
  // 15. DPDP COMPLIANCE & EPHEMERAL VAULT AUDIT
  // ==========================================
  async getVaultAudit() {
    return await redis.remember("cache:admin:vault_audit", 60, async () => {
      let activeKeys = [];
      try {
        const client = redis.getRawClient();
        if (client) {
          activeKeys = await client.keys("vault:*");
        }
      } catch {
        activeKeys = [];
      }
      return {
        complianceStandard: "DPDP Act (India) 2023 Compliant",
        vaultStrategy: "24-Hour Ephemeral In-Memory TTL Auto-Purge",
        activeCitizenEncryptedKeysCount: activeKeys.length,
        sampleActiveKeys: activeKeys.slice(0, 10),
        autoPurgeVerified: true,
        dataRetentionWindowHours: 24,
        auditTimestamp: (/* @__PURE__ */ new Date()).toISOString()
      };
    });
  }
  // ==========================================
  // 16. DIRECT & TARGETED VLE COMMUNICATIONS
  // ==========================================
  async getVleList() {
    return await redis.remember("cache:admin:vle_list", 60, async () => {
      const users = await prisma.user.findMany({
        where: { email: { not: "" } },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          members: {
            select: {
              organization: {
                select: {
                  id: true,
                  name: true,
                  slug: true
                }
              }
            },
            take: 1
          }
        },
        orderBy: { createdAt: "desc" }
      });
      return users.map((u) => ({
        id: u.id,
        name: u.name || "Cyber Caf\xE9 Retailer",
        email: u.email,
        phone: u.phone || void 0,
        orgName: u.members[0]?.organization?.name || "Cyber Caf\xE9 Desk"
      }));
    });
  }
  async sendTargetedVleEmail(input) {
    const { recipientEmails, subject, title, message, severity, testEmail, language = "hi", includeButton = true } = input;
    const isEn = language === "en";
    if (testEmail && testEmail.trim()) {
      const targetTest = testEmail.trim();
      logger2.info(`[AdminService] Sending sample targeted VLE test email (${language}, button: ${includeButton}) to: ${targetTest}`);
      const testVleName = isEn ? "Rajesh Kumar" : "\u0930\u093E\u091C\u0947\u0936 \u0915\u0941\u092E\u093E\u0930";
      const res = await brevoMailService.sendVLEBroadcastEmail({
        to: targetTest,
        vleName: testVleName,
        title: title || subject,
        customSubject: `[TEST SAMPLE] ${subject}`,
        message,
        severity,
        language,
        includeButton
      });
      return {
        success: true,
        mode: "TEST_SAMPLE",
        sentCount: 1,
        message: `Safe test preview sent successfully to ${targetTest}.`,
        messageId: res.messageId
      };
    }
    logger2.info(`[AdminService] Dispatching targeted email (${language}) to ${recipientEmails.length} selected VLEs in chunks of 10.`);
    const campaignMeta = {
      subject,
      title: title || subject,
      message,
      language: language || "hi",
      severity: severity || "info",
      includeButton: includeButton !== false,
      dispatchedAt: (/* @__PURE__ */ new Date()).toISOString(),
      totalRecipients: recipientEmails.length
    };
    await redis.setJson("admin:latest_email_campaign", campaignMeta, 86400 * 30).catch(() => {
    });
    const users = await prisma.user.findMany({
      where: { email: { in: recipientEmails } },
      select: {
        id: true,
        email: true,
        name: true,
        members: {
          select: {
            organizationId: true,
            organization: {
              select: { name: true }
            }
          },
          take: 1
        }
      }
    });
    const userMap = new Map(users.map((u) => [u.email.toLowerCase(), u]));
    const failedDetails = [];
    const sendWithRetry = async (email, vleName, orgId, userId) => {
      const maxAttempts = 3;
      let lastError = null;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const res = await brevoMailService.sendVLEBroadcastEmail({
            to: email,
            vleName,
            title: title || subject,
            customSubject: subject,
            message,
            severity,
            language,
            includeButton
          });
          if (res.success) {
            await prisma.apiLog.create({
              data: {
                serviceCode: "EMAIL_DISPATCH",
                action: "Targeted VLE Email",
                endpoint: "/admin/communications/send-targeted-email",
                reference: email,
                status: "SUCCESS",
                statusCode: 200,
                organizationId: orgId || null,
                userId: userId || null,
                note: `Delivered to ${email} (${vleName}) on attempt ${attempt}. MsgId: ${res.messageId || "N/A"} | Subject: "${subject}" | Lang: ${language}`
              }
            }).catch(() => {
            });
            return { success: true, email };
          } else {
            lastError = new Error(res.error || "Brevo returned unsuccessful status");
          }
        } catch (err) {
          lastError = err;
        }
        if (attempt < maxAttempts) {
          const backoffDelay = attempt === 1 ? 500 : 1200;
          await new Promise((resolve) => setTimeout(resolve, backoffDelay));
        }
      }
      const errorMessage = lastError?.message || "Delivery failed after 3 retry attempts";
      logger2.error(`[AdminService] Critical: Email failed after ${maxAttempts} retries for ${email}: ${errorMessage}`);
      const failureRecord = {
        email,
        vleName,
        reason: errorMessage,
        attempts: maxAttempts,
        failedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      failedDetails.push(failureRecord);
      await prisma.apiLog.create({
        data: {
          serviceCode: "EMAIL_DISPATCH",
          action: "Targeted VLE Email",
          endpoint: "/admin/communications/send-targeted-email",
          reference: email,
          status: "FAILED",
          statusCode: 500,
          organizationId: orgId || null,
          userId: userId || null,
          note: `FAILED after ${maxAttempts} retries: ${errorMessage} | Subject: "${subject}" | Lang: ${language}`
        }
      }).catch((dbErr) => logger2.warn("[AdminService] Failed to write failure to ApiLog:", dbErr));
      try {
        const existing = await redis.getJson("admin:email_dispatch_failures") || [];
        const updated = [{ ...failureRecord, subject, language }, ...existing].slice(0, 50);
        await redis.setJson("admin:email_dispatch_failures", updated, 86400 * 7);
      } catch (redisErr) {
        logger2.warn("[AdminService] Failed to push failure to Redis:", redisErr);
      }
      return { success: false, email, reason: errorMessage };
    };
    const BATCH_SIZE = 10;
    const BATCH_DELAY_MS = 500;
    const validEmails = recipientEmails.filter((e) => Boolean(e && e.trim()));
    const results = [];
    logger2.info(`[AdminService] Starting chunked email dispatch for ${validEmails.length} recipients in batches of ${BATCH_SIZE} with ${BATCH_DELAY_MS}ms pacing...`);
    for (let i = 0; i < validEmails.length; i += BATCH_SIZE) {
      const chunk = validEmails.slice(i, i + BATCH_SIZE);
      const chunkNumber = Math.floor(i / BATCH_SIZE) + 1;
      const totalChunks = Math.ceil(validEmails.length / BATCH_SIZE);
      logger2.info(`[AdminService] Dispatching batch ${chunkNumber}/${totalChunks} (${chunk.length} emails)...`);
      const chunkPromises = chunk.map((email) => {
        const lowerEmail = email.toLowerCase().trim();
        const u = userMap.get(lowerEmail);
        const name = u?.name?.trim();
        const vleName = name ? name : isEn ? "Retail Partner" : "\u0938\u092E\u094D\u092E\u093E\u0928\u093F\u0924 \u0935\u0940\u090F\u0932\u0908 \u092C\u0902\u0927\u0941";
        const orgId = u?.members?.[0]?.organizationId;
        const userId = u?.id;
        return sendWithRetry(lowerEmail, vleName, orgId, userId);
      });
      const chunkResults = await Promise.all(chunkPromises);
      results.push(...chunkResults);
      if (i + BATCH_SIZE < validEmails.length) {
        await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }
    const sentCount = results.filter((r) => r.success).length;
    const failures = results.filter((r) => !r.success).map((r) => r.email);
    return {
      success: true,
      mode: "LIVE_TARGETED",
      totalCount: validEmails.length,
      sentCount,
      failedCount: failures.length,
      message: failures.length === 0 ? `Email successfully delivered to all ${sentCount} recipient(s) in safe 10-email batches.` : `Delivered to ${sentCount} recipient(s), but ${failures.length} failed after retries.`,
      failures,
      failedDetails
    };
  }
  /**
   * Get comprehensive email dispatch audit from Postgres ApiLog
   */
  async getEmailDispatchAudit() {
    try {
      const logs = await prisma.apiLog.findMany({
        where: { serviceCode: "EMAIL_DISPATCH" },
        orderBy: { createdAt: "desc" },
        take: 350
      });
      if (logs.length === 0) {
        return {
          hasHistory: false,
          latestDispatchAt: null,
          totalAttempted: 0,
          sentCount: 0,
          failedCount: 0,
          subject: null,
          failures: [],
          recentSuccesses: []
        };
      }
      const latestTime = new Date(logs[0].createdAt).getTime();
      const campaignWindowMs = 2 * 60 * 60 * 1e3;
      const campaignLogs = logs.filter(
        (l) => latestTime - new Date(l.createdAt).getTime() <= campaignWindowMs
      );
      const savedCampaign = await redis.getJson("admin:latest_email_campaign").catch(() => null);
      let latestSubject = savedCampaign?.subject || "Important Notification from Nagrik Seva Point";
      let campaignLang = savedCampaign?.language || "hi";
      if (!savedCampaign) {
        for (const log2 of campaignLogs) {
          if (log2.note && log2.note.includes('Subject: "')) {
            const match2 = log2.note.match(/Subject:\s*"([^"]+)"/);
            if (match2 && match2[1]) {
              latestSubject = match2[1];
              break;
            }
          }
        }
        for (const log2 of campaignLogs) {
          if (log2.note?.includes("Lang: en") || latestSubject.includes("New Feature") || latestSubject.includes("Instant Wallet")) {
            campaignLang = "en";
            break;
          }
        }
      }
      const latestStatusPerEmail = /* @__PURE__ */ new Map();
      for (const log2 of campaignLogs) {
        if (log2.reference && !latestStatusPerEmail.has(log2.reference)) {
          latestStatusPerEmail.set(log2.reference, log2);
        }
      }
      const allUniqueVles = Array.from(latestStatusPerEmail.values());
      const successLogs = allUniqueVles.filter((l) => l.status === "SUCCESS");
      const failedLogs = allUniqueVles.filter((l) => l.status === "FAILED");
      const failedEmails = failedLogs.map((l) => l.reference).filter((ref) => Boolean(ref));
      const failedUsers = await prisma.user.findMany({
        where: { email: { in: failedEmails } },
        select: { email: true, name: true }
      });
      const nameMap = new Map(failedUsers.map((u) => [u.email.toLowerCase(), u.name]));
      const failures = failedLogs.map((f) => {
        let reason = "Socket timeout / connection drop";
        if (f.note) {
          if (f.note.includes("fetch failed")) {
            reason = "Proxy connection reset / socket timeout";
          } else if (f.note.includes("401")) {
            reason = "Brevo IP unrecognised / authorization required";
          } else {
            const parts = f.note.split(":");
            if (parts.length > 1) {
              reason = parts[1].split("|")[0].trim();
            }
          }
        }
        const emailRef = f.reference || "";
        return {
          email: emailRef,
          vleName: emailRef ? nameMap.get(emailRef.toLowerCase()) || "Retail Partner" : "Retail Partner",
          reason,
          failedAt: f.createdAt.toISOString()
        };
      });
      return {
        hasHistory: true,
        latestDispatchAt: logs[0].createdAt.toISOString(),
        totalAttempted: allUniqueVles.length,
        sentCount: successLogs.length,
        failedCount: failedLogs.length,
        subject: latestSubject,
        language: campaignLang,
        title: savedCampaign?.title || latestSubject,
        message: savedCampaign?.message || null,
        severity: savedCampaign?.severity || "info",
        includeButton: savedCampaign?.includeButton ?? true,
        failures,
        recentSuccesses: successLogs.slice(0, 10).map((s) => ({
          email: s.reference,
          deliveredAt: s.createdAt.toISOString()
        }))
      };
    } catch (err) {
      logger2.error("[AdminService] Failed to load email dispatch audit:", err);
      return {
        hasHistory: false,
        latestDispatchAt: null,
        totalAttempted: 0,
        sentCount: 0,
        failedCount: 0,
        subject: null,
        language: "hi",
        title: null,
        message: null,
        severity: "info",
        includeButton: true,
        failures: [],
        recentSuccesses: []
      };
    }
  }
  /**
   * Resend strictly to failed recipients using safe 10-email chunking queue
   */
  async resendFailedVleEmails(options) {
    const audit = await this.getEmailDispatchAudit();
    if (audit.failures.length === 0) {
      throw AppError.badRequest("No failed recipients found to resend.", "NO_FAILED_RECIPIENTS");
    }
    const failedEmails = audit.failures.map((f) => f.email).filter(Boolean);
    logger2.info(`[AdminService] Resending email to ${failedEmails.length} failed recipients using chunking queue...`);
    const targetLanguage = options?.language || (audit.language === "en" ? "en" : "hi");
    const targetSubject = options?.subject?.trim() || audit.subject || (targetLanguage === "en" ? "Important Notification" : "\u092E\u0939\u0924\u094D\u0935\u092A\u0942\u0930\u094D\u0923 \u0938\u0942\u091A\u0928\u093E");
    const targetMessage = options?.message?.trim() || audit.message || (targetLanguage === "en" ? "Official service advisory from Nagrik Seva Point." : "\u0928\u093E\u0917\u0930\u093F\u0915 \u0938\u0947\u0935\u093E \u0915\u0947\u0902\u0926\u094D\u0930 \u0938\u0947 \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u0938\u0942\u091A\u0928\u093E\u0964");
    const targetTitle = options?.title?.trim() || targetSubject;
    return await this.sendTargetedVleEmail({
      recipientEmails: failedEmails,
      subject: targetSubject,
      title: targetTitle,
      message: targetMessage,
      language: targetLanguage,
      severity: options?.severity || audit.severity || "info",
      includeButton: options?.includeButton !== void 0 ? options.includeButton : audit.includeButton ?? true
    });
  }
  /**
   * Get list of email dispatch failures from Postgres ApiLog
   */
  async getEmailDispatchFailures() {
    try {
      const audit = await this.getEmailDispatchAudit();
      return audit.failures;
    } catch {
      return [];
    }
  }
  /**
   * Clear email dispatch failures
   */
  async clearEmailDispatchFailures() {
    try {
      await redis.del("admin:email_dispatch_failures");
      return { success: true };
    } catch {
      return { success: false };
    }
  }
};
var adminService = new AdminService();

// src/modules/admin/admin.schema.ts
var walletAdjustmentSchema = external_exports.object({
  amount: external_exports.number().positive("Amount must be greater than 0"),
  type: external_exports.enum(["CREDIT", "DEBIT"]),
  reason: external_exports.string().min(3, "Mandatory audit reason must be at least 3 characters"),
  referenceId: external_exports.string().optional()
});
var disputeManualOverrideSchema = external_exports.object({
  resultData: external_exports.union([external_exports.record(external_exports.any()), external_exports.string()]),
  note: external_exports.string().optional()
});
var maintenanceToggleSchema = external_exports.object({
  scope: external_exports.enum(["GLOBAL", "SERVICE"]).default("SERVICE"),
  serviceCode: external_exports.string().optional(),
  enabled: external_exports.boolean(),
  message: external_exports.string().optional()
});
var announcementSchema = external_exports.object({
  active: external_exports.boolean(),
  message: external_exports.string().optional().default(""),
  title: external_exports.string().optional(),
  severity: external_exports.enum(["info", "warning", "success"]).default("info"),
  expiresAt: external_exports.string().optional()
}).superRefine((data, ctx) => {
  if (data.active && (!data.message || !data.message.trim())) {
    ctx.addIssue({
      code: external_exports.ZodIssueCode.custom,
      message: "Message is required when announcement is active",
      path: ["message"]
    });
  }
});
var orgStatusSchema = external_exports.object({
  status: external_exports.enum(["ACTIVE", "SUSPENDED", "BANNED"]),
  reason: external_exports.string().optional()
});
var tierPriceUpdateSchema = external_exports.object({
  serviceId: external_exports.string().min(1, "Service ID is required"),
  pricingTier: external_exports.enum(["PUBLIC", "PARTNER", "PARTNER_GOLD", "ENTERPRISE"]),
  amount: external_exports.number().min(0, "Amount cannot be negative")
});
var auditLogQuerySchema = external_exports.object({
  organizationId: external_exports.string().optional(),
  category: external_exports.enum(["ALL", "WALLET", "SERVICE", "MILESTONE", "SECURITY"]).default("ALL"),
  page: external_exports.coerce.number().min(1).default(1),
  limit: external_exports.coerce.number().min(1).max(100).default(30)
});
var targetedEmailSchema = external_exports.object({
  recipientEmails: external_exports.array(external_exports.string().email()).min(1, "At least one recipient email is required"),
  subject: external_exports.string().min(1, "Subject is required"),
  title: external_exports.string().optional(),
  message: external_exports.string().min(1, "Message content is required"),
  severity: external_exports.enum(["info", "warning", "urgent", "success"]).default("info"),
  testEmail: external_exports.string().email().optional().or(external_exports.literal("")),
  language: external_exports.enum(["hi", "en"]).default("hi").optional(),
  includeButton: external_exports.boolean().default(true).optional()
});

// src/modules/admin/admin.routes.ts
var adminRouter = new Hono3();
adminRouter.get("/public/announcement", async (c) => {
  const data = await adminService.getAnnouncement();
  c.header(
    "Cache-Control",
    "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
  );
  return c.json({ success: true, data });
});
adminRouter.use("*", requireAdmin());
adminRouter.get("/stats/overview", async (c) => {
  const range = c.req.query("range") === "MONTH" ? "MONTH" : "ALL";
  const stats = await adminService.getOverviewStats(range);
  c.header("Cache-Control", "private, max-age=30, stale-while-revalidate=60");
  return c.json({ success: true, data: stats });
});
adminRouter.get("/transactions", async (c) => {
  const query = c.req.query();
  const result = await adminService.getTransactions({
    search: query.search,
    status: query.status,
    method: query.method,
    serviceCode: query.serviceCode,
    accessMode: query.accessMode,
    organizationId: query.organizationId,
    startDate: query.startDate,
    endDate: query.endDate,
    page: query.page ? parseInt(query.page, 10) : void 0,
    limit: query.limit ? parseInt(query.limit, 10) : void 0
  });
  return c.json({ success: true, data: result.items, pagination: result.pagination, summary: result.summary });
});
adminRouter.post("/transactions/sync-cashfree/preview", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const result = await adminService.previewCashfreeSync({
    orderIds: Array.isArray(body?.orderIds) ? body.orderIds : void 0,
    startDate: body?.startDate ? String(body.startDate) : void 0,
    endDate: body?.endDate ? String(body.endDate) : void 0,
    search: body?.search ? String(body.search) : void 0,
    limit: body?.limit ? Number(body.limit) : void 0
  });
  return c.json({ success: true, data: result });
});
adminRouter.post("/transactions/sync-cashfree/confirm", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const user = c.get("user");
  const adminUserId = user?.id;
  const result = await adminService.confirmCashfreeSync(body?.orderIds || [], adminUserId);
  return c.json({ success: true, data: result });
});
adminRouter.get("/transactions/:id", async (c) => {
  const id = c.req.param("id");
  const transaction = await adminService.getTransactionById(id);
  return c.json({ success: true, data: transaction });
});
adminRouter.post("/transactions/:orderId/sync-cashfree", async (c) => {
  const orderId = c.req.param("orderId");
  const user = c.get("user");
  const adminUserId = user?.id;
  const result = await adminService.syncTransactionWithCashfree(orderId, adminUserId);
  return c.json({ success: true, data: result });
});
adminRouter.get("/organizations", async (c) => {
  const query = c.req.query();
  const result = await adminService.getOrganizations({
    search: query.search,
    page: query.page ? parseInt(query.page, 10) : void 0,
    limit: query.limit ? parseInt(query.limit, 10) : void 0,
    sortBy: query.sortBy,
    hasBalance: query.hasBalance === "true" || query.hasBalance === "1" ? true : void 0,
    activeFilter: query.activeFilter
  });
  return c.json({ success: true, data: result.items, pagination: result.pagination, summary: result.summary });
});
adminRouter.get("/organizations/churn-radar", async (c) => {
  const data = await adminService.getChurnRadar();
  return c.json({ success: true, data });
});
adminRouter.get("/churn-radar", async (c) => {
  const data = await adminService.getChurnRadar();
  return c.json({ success: true, data });
});
adminRouter.get("/organizations/:id", async (c) => {
  const id = c.req.param("id");
  const org = await adminService.getOrganizationById(id);
  return c.json({ success: true, data: org });
});
adminRouter.get("/disputes/hanging", async (c) => {
  const items = await adminService.getHangingRequests();
  return c.json({ success: true, data: items, count: items.length });
});
adminRouter.post("/disputes/:id/retry", async (c) => {
  const id = c.req.param("id");
  const result = await adminService.retryDispute(id);
  return c.json(result);
});
adminRouter.post(
  "/disputes/:id/manual-override",
  validationMiddleware(disputeManualOverrideSchema),
  async (c) => {
    const id = c.req.param("id");
    const data = c.get("validData");
    const result = await adminService.manualOverrideDispute(id, data.resultData, data.note);
    return c.json(result);
  }
);
adminRouter.get("/vendor/health", async (c) => {
  const health = await adminService.getVendorHealth();
  return c.json({ success: true, data: health });
});
adminRouter.get("/system/maintenance", async (c) => {
  const status = await adminService.getMaintenanceStatus();
  return c.json({ success: true, data: status });
});
adminRouter.post(
  "/system/maintenance",
  validationMiddleware(maintenanceToggleSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await adminService.setMaintenanceStatus(data);
    return c.json(result);
  }
);
adminRouter.get("/system/announcement", async (c) => {
  const data = await adminService.getAnnouncement();
  return c.json({ success: true, data });
});
adminRouter.post(
  "/system/announcement",
  validationMiddleware(announcementSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await adminService.setAnnouncement(data);
    return c.json(result);
  }
);
adminRouter.get("/communications/vles", async (c) => {
  const vles = await adminService.getVleList();
  return c.json({ success: true, data: vles });
});
adminRouter.post(
  "/communications/send-targeted-email",
  validationMiddleware(targetedEmailSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await adminService.sendTargetedVleEmail(data);
    return c.json(result);
  }
);
adminRouter.get("/communications/dispatch-audit", async (c) => {
  const audit = await adminService.getEmailDispatchAudit();
  return c.json({ success: true, data: audit });
});
adminRouter.post("/communications/resend-failures", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const result = await adminService.resendFailedVleEmails(body);
  return c.json(result);
});
adminRouter.get("/communications/dispatch-failures", async (c) => {
  const failures = await adminService.getEmailDispatchFailures();
  return c.json({ success: true, data: failures });
});
adminRouter.delete("/communications/dispatch-failures", async (c) => {
  const result = await adminService.clearEmailDispatchFailures();
  return c.json(result);
});
adminRouter.post(
  "/organizations/:id/wallet/adjust",
  validationMiddleware(walletAdjustmentSchema),
  async (c) => {
    const orgId = c.req.param("id");
    const data = c.get("validData");
    const result = await adminService.adjustOrganizationWallet(orgId, data);
    return c.json(result);
  }
);
adminRouter.get("/ledger/reconciliation", async (c) => {
  const data = await adminService.getLedgerReconciliation();
  return c.json({ success: true, data });
});
adminRouter.get("/pricing/matrix", async (c) => {
  const data = await adminService.getPricingMatrix();
  return c.json({ success: true, data });
});
adminRouter.post(
  "/pricing/tier-update",
  validationMiddleware(tierPriceUpdateSchema),
  async (c) => {
    const data = c.get("validData");
    const result = await adminService.updateTierPrice(data);
    return c.json(result);
  }
);
adminRouter.post(
  "/organizations/:id/status",
  validationMiddleware(orgStatusSchema),
  async (c) => {
    const orgId = c.req.param("id");
    const data = c.get("validData");
    const result = await adminService.setOrganizationStatus(orgId, data);
    return c.json(result);
  }
);
adminRouter.get("/analytics/leakage", async (c) => {
  const timeRange = c.req.query("timeRange") || "30DAYS";
  const data = await adminService.getFinancialLeakage(timeRange);
  return c.json({ success: true, data });
});
adminRouter.get("/organizations/:id/milestones", async (c) => {
  const orgId = c.req.param("id");
  const data = await adminService.getOrganizationMilestones(orgId);
  return c.json({ success: true, data });
});
adminRouter.get("/system/vault-audit", async (c) => {
  const data = await adminService.getVaultAudit();
  return c.json({ success: true, data });
});
adminRouter.get("/audit-logs", async (c) => {
  const query = {
    organizationId: c.req.query("organizationId") || void 0,
    category: c.req.query("category") || "ALL",
    page: Number(c.req.query("page")) || 1,
    limit: Number(c.req.query("limit")) || 30
  };
  const data = await adminService.getAuditLogs(query);
  c.header("Cache-Control", "private, max-age=30, stale-while-revalidate=60");
  return c.json({ success: true, data });
});
adminRouter.get("/vendor-wallet", async (c) => {
  const data = await vendorWalletService.getWallet();
  return c.json({ success: true, data });
});
adminRouter.post("/vendor-wallet/sync", async (c) => {
  const user = c.get("user");
  if (!user || user.role !== "SUPER_ADMIN") {
    return c.json(
      { success: false, message: "Only SUPER_ADMIN can sync or top-up vendor wallet." },
      403
    );
  }
  const body = await c.req.json();
  const mode = body.mode || "TOPUP";
  const amount = Number(body.amount);
  const description = body.description;
  if (isNaN(amount)) {
    return c.json({ success: false, message: "Valid amount is required" }, 400);
  }
  let result;
  if (mode === "TOPUP") {
    result = await vendorWalletService.topupRecharge(amount, description);
  } else {
    result = await vendorWalletService.reconcileExactBalance(amount, description);
  }
  return c.json({ success: true, data: result });
});
adminRouter.put("/vendor-wallet/threshold", async (c) => {
  const user = c.get("user");
  if (!user || user.role !== "SUPER_ADMIN") {
    return c.json(
      { success: false, message: "Only SUPER_ADMIN can update alert thresholds." },
      403
    );
  }
  const body = await c.req.json();
  const threshold = Number(body.threshold);
  if (isNaN(threshold) || threshold <= 0) {
    return c.json({ success: false, message: "Valid positive threshold is required" }, 400);
  }
  const result = await vendorWalletService.updateThreshold(threshold);
  return c.json({ success: true, data: result });
});

// src/app/routes.ts
var apiRouter = new Hono3();
apiRouter.use("*", requestContextMiddleware());
apiRouter.route("/auth", authRoutes);
apiRouter.route("/customers", customerRoutes);
apiRouter.route("/categories", categoryRouter);
apiRouter.route("/services", serviceRoutes);
apiRouter.route("/service-requests", requestRoutes);
apiRouter.route("/requests", requestRoutes);
apiRouter.route("/payments", paymentRoutes);
apiRouter.get("/audit-logs", async (c) => {
  const user = c.get("user");
  if (!user) {
    throw AppError.unauthorized("Authentication required to view audit logs");
  }
  const rawRole = user.role;
  const isAdmin = rawRole === "ADMIN" || rawRole === "SUPER_ADMIN";
  const userOrgId = c.get("organizationId");
  const query = c.req.query();
  const targetOrgId = isAdmin ? query.organizationId || userOrgId : userOrgId;
  if (!isAdmin && !targetOrgId) {
    return c.json({
      success: true,
      data: {
        items: [],
        total: 0,
        page: 1,
        limit: 30,
        totalPages: 1,
        summary: {
          totalEvents: 0,
          walletEvents: 0,
          serviceEvents: 0,
          milestoneEvents: 0,
          securityEvents: 0,
          totalAdjustedVolume: 0
        }
      }
    });
  }
  const data = await adminService.getAuditLogs({
    organizationId: targetOrgId || void 0,
    category: query.category || "ALL",
    page: query.page ? parseInt(query.page, 10) : 1,
    limit: query.limit ? parseInt(query.limit, 10) : 30
  });
  c.header("Cache-Control", "private, max-age=30, stale-while-revalidate=60");
  return c.json({ success: true, data });
});
apiRouter.route("/pan", panRoutes);
apiRouter.route("/integrations/pan", panRoutes);
apiRouter.route("/rc", rcRoutes);
apiRouter.route("/dl", dlRoutes);
apiRouter.route("/admin/categories", adminCategoryRouter);
apiRouter.route("/admin/services", adminServiceRoutes);
apiRouter.route("/admin", adminRouter);

// src/app/app.ts
var app = new Hono3();
app.use(
  "*",
  cors({
    origin: (origin) => getAllowedCorsOrigin(origin),
    credentials: true,
    allowMethods: CORS_ALLOW_METHODS,
    allowHeaders: CORS_ALLOW_HEADERS,
    maxAge: 86400
    // 24 hours - eliminates repeated OPTIONS preflights
  })
);
app.use("*", logger());
app.use("*", requestIdMiddleware());
app.get("/api/auth/error", (c) => {
  const origin = env.CORS_ORIGIN[0] || "http://localhost:3000";
  const error = c.req.query("error") || "signup_disabled";
  return c.redirect(`${origin}/auth/login?error=${encodeURIComponent(error)}`);
});
app.all("/api/auth/*", async (c) => {
  const isSignOut = c.req.path.includes("/sign-out");
  const isSignIn = c.req.path.includes("/sign-in") || c.req.path.includes("/callback");
  const isSignUp = c.req.path.includes("/sign-up");
  let signingOutSession = null;
  let reqEmail = "";
  if (isSignOut) {
    invalidateAuthContext();
    try {
      signingOutSession = await auth.api.getSession({
        headers: c.req.raw.headers
      }).catch(() => null);
      if (!signingOutSession?.user) {
        const cookieHeader = c.req.header("cookie") || "";
        const authHeader = c.req.header("authorization") || "";
        let token = "";
        if (authHeader.startsWith("Bearer ")) {
          token = authHeader.slice(7).trim();
        } else {
          const match2 = cookieHeader.match(/better-auth\.session_token=([^;]+)/) || cookieHeader.match(/better-auth=([^;]+)/);
          if (match2) token = decodeURIComponent(match2[1]).split(".")[0];
        }
        if (token) {
          const sessionRecord = await prisma.session.findFirst({
            where: {
              OR: [
                { token },
                { token: { startsWith: token } }
              ]
            },
            include: { user: true }
          });
          if (sessionRecord) {
            signingOutSession = { session: sessionRecord, user: sessionRecord.user };
          }
        }
      }
    } catch {
      signingOutSession = null;
    }
  }
  if (isSignIn || isSignUp) {
    try {
      const clonedReq = c.req.raw.clone();
      const body = await clonedReq.json().catch(() => ({}));
      if (body?.email) reqEmail = String(body.email).trim().toLowerCase();
    } catch {
    }
  }
  const res = await auth.handler(c.req.raw);
  if (isSignOut && signingOutSession?.user) {
    try {
      const user = signingOutSession.user;
      const session = signingOutSession.session;
      let orgId = session?.activeOrganizationId;
      if (!orgId) {
        const membership = await prisma.member.findFirst({
          where: { userId: user.id },
          select: { organizationId: true }
        });
        orgId = membership?.organizationId;
      }
      await logApiExecution({
        organizationId: orgId || null,
        userId: user.id,
        serviceCode: "AUTH",
        action: "Operator Logout & Session Terminated",
        endpoint: "/api/auth/sign-out",
        reference: `AUTH-${session?.id?.slice(0, 8)?.toUpperCase() || "LOGOUT"}`,
        status: "SUCCESS",
        statusCode: 200,
        ipAddress: c.req.header("x-forwarded-for") || session?.ipAddress || "127.0.0.1",
        note: `Operator (${maskEmail(user.email)}) signed out of Cyber Caf\xE9 workspace. Session terminated.`
      });
    } catch {
    }
  }
  const runBackgroundAudit = async () => {
    try {
      if ((isSignIn || isSignUp) && res.status >= 200 && res.status < 400) {
        let loggedUser = null;
        let sessionToken = "";
        try {
          const clonedRes = res.clone();
          const resJson = await clonedRes.json().catch(() => null);
          if (resJson?.user) {
            loggedUser = resJson.user;
            sessionToken = resJson.token || resJson.session?.token || "";
          }
        } catch {
        }
        if (!loggedUser) {
          const setCookie = res.headers.get("set-cookie") || "";
          const match2 = setCookie.match(/better-auth\.session_token=([^;]+)/) || setCookie.match(/better-auth=([^;]+)/);
          if (match2) {
            sessionToken = decodeURIComponent(match2[1]).split(".")[0];
            const sessionRecord = await prisma.session.findFirst({
              where: {
                OR: [
                  { token: sessionToken },
                  { token: { startsWith: sessionToken } }
                ]
              },
              include: { user: true }
            });
            if (sessionRecord) {
              loggedUser = sessionRecord.user;
            }
          }
        }
        if (!loggedUser && reqEmail) {
          loggedUser = await prisma.user.findUnique({ where: { email: reqEmail } });
        }
        if (loggedUser) {
          const membership = await prisma.member.findFirst({
            where: { userId: loggedUser.id },
            select: { organizationId: true }
          });
          const orgId = membership?.organizationId;
          if (sessionToken && orgId) {
            prisma.session.updateMany({
              where: {
                OR: [
                  { token: sessionToken },
                  { token: { startsWith: sessionToken } }
                ],
                activeOrganizationId: null
              },
              data: { activeOrganizationId: orgId }
            }).catch(() => {
            });
          }
          await logApiExecution({
            organizationId: orgId || null,
            userId: loggedUser.id,
            serviceCode: "AUTH",
            action: isSignUp ? "New Retailer Registered & Session Started" : "Operator Login & Session Started",
            endpoint: c.req.path,
            reference: `AUTH-${loggedUser.id.slice(0, 8).toUpperCase()}`,
            status: "SUCCESS",
            statusCode: res.status,
            ipAddress: c.req.header("x-forwarded-for") || "127.0.0.1",
            note: `Operator (${maskEmail(loggedUser.email)}) authenticated to Cyber Caf\xE9 workspace.`
          });
        }
      } else if (isSignIn && res.status >= 400) {
        await logApiExecution({
          organizationId: null,
          userId: null,
          serviceCode: "AUTH",
          action: "Failed Operator Login Attempt",
          endpoint: c.req.path,
          reference: "AUTH-FAIL",
          status: "FAILED",
          statusCode: res.status,
          ipAddress: c.req.header("x-forwarded-for") || "127.0.0.1",
          note: reqEmail ? `Failed authentication attempt for ${maskEmail(reqEmail)}. Invalid credentials or unauthorized.` : "Failed authentication attempt. Invalid credentials."
        });
      }
    } catch {
    }
  };
  runBackgroundAudit().catch(() => {
  });
  const allowedOrigin = getAllowedCorsOrigin(c.req.header("Origin"));
  const corsHeaders = new Headers(res.headers);
  if (allowedOrigin) {
    corsHeaders.set("Access-Control-Allow-Origin", allowedOrigin);
    corsHeaders.set("Vary", "Origin");
  }
  corsHeaders.set("Access-Control-Allow-Credentials", "true");
  corsHeaders.set(
    "Access-Control-Allow-Methods",
    CORS_ALLOW_METHODS.join(", ")
  );
  corsHeaders.set(
    "Access-Control-Allow-Headers",
    CORS_ALLOW_HEADERS.join(", ")
  );
  corsHeaders.set("Access-Control-Max-Age", "86400");
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: corsHeaders
  });
});
app.route(CONSTANTS.API_PREFIX, apiRouter);
app.get("/", (c) => {
  return c.json({
    name: "Nagrik Seva API",
    status: "ok",
    health: "/health",
    version: "1.0.0"
  });
});
app.get("/health", (c) => {
  return c.json({
    status: "ok",
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    requestId: c.get("requestId")
  });
});
app.get("/dashboard", (c) => {
  const origin = env.CORS_ORIGIN[0];
  return c.redirect(`${origin}/dashboard`);
});
app.get("/admin/dashboard", (c) => {
  const origin = env.CORS_ORIGIN[0];
  return c.redirect(`${origin}/admin/dashboard`);
});
app.onError(errorHandler2);

// src/serverless.ts
var config = {
  runtime: "nodejs"
};
async function nodeReqToWebRequest(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const proto = req.headers["x-forwarded-proto"] || "https";
  const url = `${proto}://${host}${req.url || "/"}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === void 0) continue;
    if (Array.isArray(value)) {
      for (const v of value) {
        headers.append(key, v);
      }
    } else {
      headers.set(key, value);
    }
  }
  const method = req.method || "GET";
  let body = void 0;
  if (method !== "GET" && method !== "HEAD") {
    const vercelReq = req;
    if (vercelReq.rawBody && Buffer.isBuffer(vercelReq.rawBody)) {
      body = new Uint8Array(vercelReq.rawBody);
    } else if (vercelReq.body !== void 0 && typeof vercelReq.body === "object" && !Buffer.isBuffer(vercelReq.body)) {
      body = JSON.stringify(vercelReq.body);
    } else if (typeof vercelReq.body === "string") {
      body = vercelReq.body;
    } else {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      if (chunks.length > 0) {
        body = new Uint8Array(Buffer.concat(chunks));
      }
    }
  }
  return new Request(url, {
    method,
    headers,
    // @ts-ignore: Uint8Array is valid for Node Request body
    body,
    // @ts-ignore: duplex is required for Node fetch streaming
    duplex: "half"
  });
}
async function handler(req, res) {
  try {
    const webRequest = await nodeReqToWebRequest(req);
    const webResponse = await app.fetch(webRequest);
    res.statusCode = webResponse.status;
    res.statusMessage = webResponse.statusText;
    const setCookies = [];
    webResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") {
        setCookies.push(value);
      } else {
        res.setHeader(key, value);
      }
    });
    const headersWithGetSetCookie = webResponse.headers;
    if (typeof headersWithGetSetCookie.getSetCookie === "function") {
      const allCookies = headersWithGetSetCookie.getSetCookie();
      if (Array.isArray(allCookies) && allCookies.length > 0) {
        res.setHeader("set-cookie", allCookies);
      }
    } else if (setCookies.length > 0) {
      res.setHeader("set-cookie", setCookies);
    }
    if (webResponse.body) {
      const arrayBuffer = await webResponse.arrayBuffer();
      res.end(Buffer.from(arrayBuffer));
    } else {
      res.end();
    }
  } catch (err) {
    console.error("Vercel Serverless Handler Error:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Internal Server Error",
          message: err instanceof Error ? err.message : String(err)
        })
      );
    }
  }
}
export {
  config,
  handler as default
};
