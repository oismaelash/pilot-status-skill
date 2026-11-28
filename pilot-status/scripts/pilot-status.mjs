#!/usr/bin/env node
// Pilot Status CLI — https://github.com/oismaelash/pilot-status-skill (MIT). Generated file.
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/main.ts
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

// src/credentials.ts
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
function configDir(env = process.env) {
  const base = env.XDG_CONFIG_HOME?.trim() || join(homedir(), ".config");
  return join(base, "pilot-status");
}
var KEYCHAIN_SERVICE = "pilot-status-cli";
var KEYCHAIN_ACCOUNT = "credentials";
function macKeychain(spawn2 = spawnSync) {
  return {
    name: "macos-keychain",
    read() {
      const r = spawn2("security", ["find-generic-password", "-s", KEYCHAIN_SERVICE, "-a", KEYCHAIN_ACCOUNT, "-w"], {
        encoding: "utf8"
      });
      return r.status === 0 ? String(r.stdout).trim() : null;
    },
    write(data) {
      const r = spawn2(
        "security",
        ["add-generic-password", "-U", "-s", KEYCHAIN_SERVICE, "-a", KEYCHAIN_ACCOUNT, "-w", data],
        { encoding: "utf8" }
      );
      if (r.status !== 0) throw new Error("Could not write to the macOS Keychain");
    },
    clear() {
      spawn2("security", ["delete-generic-password", "-s", KEYCHAIN_SERVICE, "-a", KEYCHAIN_ACCOUNT], {
        encoding: "utf8"
      });
    }
  };
}
function linuxSecretTool(spawn2 = spawnSync) {
  const attrs = ["service", KEYCHAIN_SERVICE, "account", KEYCHAIN_ACCOUNT];
  return {
    name: "secret-service",
    read() {
      const r = spawn2("secret-tool", ["lookup", ...attrs], { encoding: "utf8" });
      return r.status === 0 && String(r.stdout).trim() ? String(r.stdout).trim() : null;
    },
    write(data) {
      const r = spawn2("secret-tool", ["store", "--label=Pilot Status CLI", ...attrs], {
        input: data,
        encoding: "utf8"
      });
      if (r.status !== 0) throw new Error("Could not write to the Secret Service");
    },
    clear() {
      spawn2("secret-tool", ["clear", ...attrs], { encoding: "utf8" });
    }
  };
}
function fileBackend(dir) {
  const path2 = join(dir, "credentials.json");
  return {
    name: "file",
    read() {
      if (!existsSync(path2)) return null;
      if (process.platform !== "win32" && (statSync(path2).mode & 63) !== 0) {
        throw new Error(`${path2} is readable by other users; run: chmod 600 "${path2}"`);
      }
      return readFileSync(path2, "utf8");
    },
    write(data) {
      mkdirSync(dir, { recursive: true, mode: 448 });
      const tmp = `${path2}.${process.pid}.tmp`;
      writeFileSync(tmp, data, { mode: 384 });
      chmodSync(tmp, 384);
      renameSync(tmp, path2);
    },
    clear() {
      if (existsSync(path2)) unlinkSync(path2);
    }
  };
}
function hasBinary(bin, spawn2) {
  const r = spawn2("which", [bin], { encoding: "utf8" });
  return r.status === 0;
}
function selectBackend(env = process.env, platform = process.platform, spawn2 = spawnSync) {
  const dir = configDir(env);
  if (env.PILOT_STATUS_CREDENTIALS === "file") return fileBackend(dir);
  if (platform === "darwin" && env.PILOT_STATUS_CREDENTIALS === "keychain" && hasBinary("security", spawn2)) {
    return macKeychain(spawn2);
  }
  if (platform === "linux" && hasBinary("secret-tool", spawn2) && env.DBUS_SESSION_BUS_ADDRESS) {
    return linuxSecretTool(spawn2);
  }
  return fileBackend(dir);
}
var CredentialStore = class {
  constructor(backend) {
    this.backend = backend;
  }
  get backendName() {
    return this.backend.name;
  }
  load() {
    const raw = this.backend.read();
    if (!raw) return { version: 1, profiles: {} };
    const parsed = JSON.parse(raw);
    return { version: 1, profiles: parsed.profiles ?? {}, defaultProfile: parsed.defaultProfile };
  }
  save(file) {
    if (Object.keys(file.profiles).length === 0) {
      this.backend.clear();
      return;
    }
    this.backend.write(JSON.stringify(file));
  }
  getProfile(name) {
    return this.load().profiles[name];
  }
  putProfile(name, profile, makeDefault = false) {
    const file = this.load();
    file.profiles[name] = profile;
    if (makeDefault || !file.defaultProfile) file.defaultProfile = name;
    this.save(file);
  }
  removeProfile(name) {
    const file = this.load();
    if (!file.profiles[name]) return false;
    delete file.profiles[name];
    if (file.defaultProfile === name) file.defaultProfile = Object.keys(file.profiles)[0];
    this.save(file);
    return true;
  }
};
async function withLock(dir, fn, opts = {}) {
  const timeoutMs = opts.timeoutMs ?? 15e3;
  const staleMs = opts.staleMs ?? 3e4;
  const sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  mkdirSync(dir, { recursive: true, mode: 448 });
  const lock = join(dir, "refresh.lock");
  const started = Date.now();
  for (; ; ) {
    try {
      closeSync(openSync(lock, "wx", 384));
      break;
    } catch {
      if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs > staleMs) {
        unlinkSync(lock);
        continue;
      }
      if (Date.now() - started > timeoutMs) throw new Error("Timed out waiting for the credentials lock");
      await sleep(100);
    }
  }
  try {
    return await fn();
  } finally {
    rmSync(lock, { force: true });
  }
}

// src/cli.ts
import { readFileSync as readFileSync2 } from "node:fs";

// ../../node_modules/zod-to-json-schema/dist/esm/Options.js
var ignoreOverride = Symbol("Let zodToJsonSchema decide on which parser to use");
var defaultOptions = {
  name: void 0,
  $refStrategy: "root",
  basePath: ["#"],
  effectStrategy: "input",
  pipeStrategy: "all",
  dateStrategy: "format:date-time",
  mapStrategy: "entries",
  removeAdditionalStrategy: "passthrough",
  allowedAdditionalProperties: true,
  rejectedAdditionalProperties: false,
  definitionPath: "definitions",
  target: "jsonSchema7",
  strictUnions: false,
  definitions: {},
  errorMessages: false,
  markdownDescription: false,
  patternStrategy: "escape",
  applyRegexFlags: false,
  emailStrategy: "format:email",
  base64Strategy: "contentEncoding:base64",
  nameStrategy: "ref",
  openAiAnyTypeName: "OpenAiAnyType"
};
var getDefaultOptions = (options) => typeof options === "string" ? {
  ...defaultOptions,
  name: options
} : {
  ...defaultOptions,
  ...options
};

// ../../node_modules/zod-to-json-schema/dist/esm/Refs.js
var getRefs = (options) => {
  const _options = getDefaultOptions(options);
  const currentPath = _options.name !== void 0 ? [..._options.basePath, _options.definitionPath, _options.name] : _options.basePath;
  return {
    ..._options,
    flags: { hasReferencedOpenAiAnyType: false },
    currentPath,
    propertyPath: void 0,
    seen: new Map(Object.entries(_options.definitions).map(([name, def]) => [
      def._def,
      {
        def: def._def,
        path: [..._options.basePath, _options.definitionPath, name],
        // Resolution of references will be forced even though seen, so it's ok that the schema is undefined here for now.
        jsonSchema: void 0
      }
    ]))
  };
};

// ../../node_modules/zod-to-json-schema/dist/esm/errorMessages.js
function addErrorMessage(res, key, errorMessage, refs) {
  if (!refs?.errorMessages)
    return;
  if (errorMessage) {
    res.errorMessage = {
      ...res.errorMessage,
      [key]: errorMessage
    };
  }
}
function setResponseValueAndErrors(res, key, value, errorMessage, refs) {
  res[key] = value;
  addErrorMessage(res, key, errorMessage, refs);
}

// ../../node_modules/zod-to-json-schema/dist/esm/getRelativePath.js
var getRelativePath = (pathA, pathB) => {
  let i = 0;
  for (; i < pathA.length && i < pathB.length; i++) {
    if (pathA[i] !== pathB[i])
      break;
  }
  return [(pathA.length - i).toString(), ...pathB.slice(i)].join("/");
};

// ../../node_modules/zod/v3/external.js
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

// ../../node_modules/zod/v3/helpers/util.js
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

// ../../node_modules/zod/v3/ZodError.js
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

// ../../node_modules/zod/v3/locales/en.js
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

// ../../node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// ../../node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path: path2, errorMaps, issueData } = params;
  const fullPath = [...path2, ...issueData.path || []];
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

// ../../node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// ../../node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path2, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path2;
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
var BRAND = Symbol("zod_brand");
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

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/any.js
function parseAnyDef(refs) {
  if (refs.target !== "openAi") {
    return {};
  }
  const anyDefinitionPath = [
    ...refs.basePath,
    refs.definitionPath,
    refs.openAiAnyTypeName
  ];
  refs.flags.hasReferencedOpenAiAnyType = true;
  return {
    $ref: refs.$refStrategy === "relative" ? getRelativePath(anyDefinitionPath, refs.currentPath) : anyDefinitionPath.join("/")
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/array.js
function parseArrayDef(def, refs) {
  const res = {
    type: "array"
  };
  if (def.type?._def && def.type?._def?.typeName !== ZodFirstPartyTypeKind.ZodAny) {
    res.items = parseDef(def.type._def, {
      ...refs,
      currentPath: [...refs.currentPath, "items"]
    });
  }
  if (def.minLength) {
    setResponseValueAndErrors(res, "minItems", def.minLength.value, def.minLength.message, refs);
  }
  if (def.maxLength) {
    setResponseValueAndErrors(res, "maxItems", def.maxLength.value, def.maxLength.message, refs);
  }
  if (def.exactLength) {
    setResponseValueAndErrors(res, "minItems", def.exactLength.value, def.exactLength.message, refs);
    setResponseValueAndErrors(res, "maxItems", def.exactLength.value, def.exactLength.message, refs);
  }
  return res;
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/bigint.js
function parseBigintDef(def, refs) {
  const res = {
    type: "integer",
    format: "int64"
  };
  if (!def.checks)
    return res;
  for (const check of def.checks) {
    switch (check.kind) {
      case "min":
        if (refs.target === "jsonSchema7") {
          if (check.inclusive) {
            setResponseValueAndErrors(res, "minimum", check.value, check.message, refs);
          } else {
            setResponseValueAndErrors(res, "exclusiveMinimum", check.value, check.message, refs);
          }
        } else {
          if (!check.inclusive) {
            res.exclusiveMinimum = true;
          }
          setResponseValueAndErrors(res, "minimum", check.value, check.message, refs);
        }
        break;
      case "max":
        if (refs.target === "jsonSchema7") {
          if (check.inclusive) {
            setResponseValueAndErrors(res, "maximum", check.value, check.message, refs);
          } else {
            setResponseValueAndErrors(res, "exclusiveMaximum", check.value, check.message, refs);
          }
        } else {
          if (!check.inclusive) {
            res.exclusiveMaximum = true;
          }
          setResponseValueAndErrors(res, "maximum", check.value, check.message, refs);
        }
        break;
      case "multipleOf":
        setResponseValueAndErrors(res, "multipleOf", check.value, check.message, refs);
        break;
    }
  }
  return res;
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/boolean.js
function parseBooleanDef() {
  return {
    type: "boolean"
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/branded.js
function parseBrandedDef(_def, refs) {
  return parseDef(_def.type._def, refs);
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/catch.js
var parseCatchDef = (def, refs) => {
  return parseDef(def.innerType._def, refs);
};

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/date.js
function parseDateDef(def, refs, overrideDateStrategy) {
  const strategy = overrideDateStrategy ?? refs.dateStrategy;
  if (Array.isArray(strategy)) {
    return {
      anyOf: strategy.map((item, i) => parseDateDef(def, refs, item))
    };
  }
  switch (strategy) {
    case "string":
    case "format:date-time":
      return {
        type: "string",
        format: "date-time"
      };
    case "format:date":
      return {
        type: "string",
        format: "date"
      };
    case "integer":
      return integerDateParser(def, refs);
  }
}
var integerDateParser = (def, refs) => {
  const res = {
    type: "integer",
    format: "unix-time"
  };
  if (refs.target === "openApi3") {
    return res;
  }
  for (const check of def.checks) {
    switch (check.kind) {
      case "min":
        setResponseValueAndErrors(
          res,
          "minimum",
          check.value,
          // This is in milliseconds
          check.message,
          refs
        );
        break;
      case "max":
        setResponseValueAndErrors(
          res,
          "maximum",
          check.value,
          // This is in milliseconds
          check.message,
          refs
        );
        break;
    }
  }
  return res;
};

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/default.js
function parseDefaultDef(_def, refs) {
  return {
    ...parseDef(_def.innerType._def, refs),
    default: _def.defaultValue()
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/effects.js
function parseEffectsDef(_def, refs) {
  return refs.effectStrategy === "input" ? parseDef(_def.schema._def, refs) : parseAnyDef(refs);
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/enum.js
function parseEnumDef(def) {
  return {
    type: "string",
    enum: Array.from(def.values)
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/intersection.js
var isJsonSchema7AllOfType = (type) => {
  if ("type" in type && type.type === "string")
    return false;
  return "allOf" in type;
};
function parseIntersectionDef(def, refs) {
  const allOf = [
    parseDef(def.left._def, {
      ...refs,
      currentPath: [...refs.currentPath, "allOf", "0"]
    }),
    parseDef(def.right._def, {
      ...refs,
      currentPath: [...refs.currentPath, "allOf", "1"]
    })
  ].filter((x) => !!x);
  let unevaluatedProperties = refs.target === "jsonSchema2019-09" ? { unevaluatedProperties: false } : void 0;
  const mergedAllOf = [];
  allOf.forEach((schema) => {
    if (isJsonSchema7AllOfType(schema)) {
      mergedAllOf.push(...schema.allOf);
      if (schema.unevaluatedProperties === void 0) {
        unevaluatedProperties = void 0;
      }
    } else {
      let nestedSchema = schema;
      if ("additionalProperties" in schema && schema.additionalProperties === false) {
        const { additionalProperties, ...rest } = schema;
        nestedSchema = rest;
      } else {
        unevaluatedProperties = void 0;
      }
      mergedAllOf.push(nestedSchema);
    }
  });
  return mergedAllOf.length ? {
    allOf: mergedAllOf,
    ...unevaluatedProperties
  } : void 0;
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/literal.js
function parseLiteralDef(def, refs) {
  const parsedType = typeof def.value;
  if (parsedType !== "bigint" && parsedType !== "number" && parsedType !== "boolean" && parsedType !== "string") {
    return {
      type: Array.isArray(def.value) ? "array" : "object"
    };
  }
  if (refs.target === "openApi3") {
    return {
      type: parsedType === "bigint" ? "integer" : parsedType,
      enum: [def.value]
    };
  }
  return {
    type: parsedType === "bigint" ? "integer" : parsedType,
    const: def.value
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/string.js
var emojiRegex2 = void 0;
var zodPatterns = {
  /**
   * `c` was changed to `[cC]` to replicate /i flag
   */
  cuid: /^[cC][^\s-]{8,}$/,
  cuid2: /^[0-9a-z]+$/,
  ulid: /^[0-9A-HJKMNP-TV-Z]{26}$/,
  /**
   * `a-z` was added to replicate /i flag
   */
  email: /^(?!\.)(?!.*\.\.)([a-zA-Z0-9_'+\-\.]*)[a-zA-Z0-9_+-]@([a-zA-Z0-9][a-zA-Z0-9\-]*\.)+[a-zA-Z]{2,}$/,
  /**
   * Constructed a valid Unicode RegExp
   *
   * Lazily instantiate since this type of regex isn't supported
   * in all envs (e.g. React Native).
   *
   * See:
   * https://github.com/colinhacks/zod/issues/2433
   * Fix in Zod:
   * https://github.com/colinhacks/zod/commit/9340fd51e48576a75adc919bff65dbc4a5d4c99b
   */
  emoji: () => {
    if (emojiRegex2 === void 0) {
      emojiRegex2 = RegExp("^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$", "u");
    }
    return emojiRegex2;
  },
  /**
   * Unused
   */
  uuid: /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/,
  /**
   * Unused
   */
  ipv4: /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/,
  ipv4Cidr: /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/,
  /**
   * Unused
   */
  ipv6: /^(([a-f0-9]{1,4}:){7}|::([a-f0-9]{1,4}:){0,6}|([a-f0-9]{1,4}:){1}:([a-f0-9]{1,4}:){0,5}|([a-f0-9]{1,4}:){2}:([a-f0-9]{1,4}:){0,4}|([a-f0-9]{1,4}:){3}:([a-f0-9]{1,4}:){0,3}|([a-f0-9]{1,4}:){4}:([a-f0-9]{1,4}:){0,2}|([a-f0-9]{1,4}:){5}:([a-f0-9]{1,4}:){0,1})([a-f0-9]{1,4}|(((25[0-5])|(2[0-4][0-9])|(1[0-9]{2})|([0-9]{1,2}))\.){3}((25[0-5])|(2[0-4][0-9])|(1[0-9]{2})|([0-9]{1,2})))$/,
  ipv6Cidr: /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/,
  base64: /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/,
  base64url: /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/,
  nanoid: /^[a-zA-Z0-9_-]{21}$/,
  jwt: /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/
};
function parseStringDef(def, refs) {
  const res = {
    type: "string"
  };
  if (def.checks) {
    for (const check of def.checks) {
      switch (check.kind) {
        case "min":
          setResponseValueAndErrors(res, "minLength", typeof res.minLength === "number" ? Math.max(res.minLength, check.value) : check.value, check.message, refs);
          break;
        case "max":
          setResponseValueAndErrors(res, "maxLength", typeof res.maxLength === "number" ? Math.min(res.maxLength, check.value) : check.value, check.message, refs);
          break;
        case "email":
          switch (refs.emailStrategy) {
            case "format:email":
              addFormat(res, "email", check.message, refs);
              break;
            case "format:idn-email":
              addFormat(res, "idn-email", check.message, refs);
              break;
            case "pattern:zod":
              addPattern(res, zodPatterns.email, check.message, refs);
              break;
          }
          break;
        case "url":
          addFormat(res, "uri", check.message, refs);
          break;
        case "uuid":
          addFormat(res, "uuid", check.message, refs);
          break;
        case "regex":
          addPattern(res, check.regex, check.message, refs);
          break;
        case "cuid":
          addPattern(res, zodPatterns.cuid, check.message, refs);
          break;
        case "cuid2":
          addPattern(res, zodPatterns.cuid2, check.message, refs);
          break;
        case "startsWith":
          addPattern(res, RegExp(`^${escapeLiteralCheckValue(check.value, refs)}`), check.message, refs);
          break;
        case "endsWith":
          addPattern(res, RegExp(`${escapeLiteralCheckValue(check.value, refs)}$`), check.message, refs);
          break;
        case "datetime":
          addFormat(res, "date-time", check.message, refs);
          break;
        case "date":
          addFormat(res, "date", check.message, refs);
          break;
        case "time":
          addFormat(res, "time", check.message, refs);
          break;
        case "duration":
          addFormat(res, "duration", check.message, refs);
          break;
        case "length":
          setResponseValueAndErrors(res, "minLength", typeof res.minLength === "number" ? Math.max(res.minLength, check.value) : check.value, check.message, refs);
          setResponseValueAndErrors(res, "maxLength", typeof res.maxLength === "number" ? Math.min(res.maxLength, check.value) : check.value, check.message, refs);
          break;
        case "includes": {
          addPattern(res, RegExp(escapeLiteralCheckValue(check.value, refs)), check.message, refs);
          break;
        }
        case "ip": {
          if (check.version !== "v6") {
            addFormat(res, "ipv4", check.message, refs);
          }
          if (check.version !== "v4") {
            addFormat(res, "ipv6", check.message, refs);
          }
          break;
        }
        case "base64url":
          addPattern(res, zodPatterns.base64url, check.message, refs);
          break;
        case "jwt":
          addPattern(res, zodPatterns.jwt, check.message, refs);
          break;
        case "cidr": {
          if (check.version !== "v6") {
            addPattern(res, zodPatterns.ipv4Cidr, check.message, refs);
          }
          if (check.version !== "v4") {
            addPattern(res, zodPatterns.ipv6Cidr, check.message, refs);
          }
          break;
        }
        case "emoji":
          addPattern(res, zodPatterns.emoji(), check.message, refs);
          break;
        case "ulid": {
          addPattern(res, zodPatterns.ulid, check.message, refs);
          break;
        }
        case "base64": {
          switch (refs.base64Strategy) {
            case "format:binary": {
              addFormat(res, "binary", check.message, refs);
              break;
            }
            case "contentEncoding:base64": {
              setResponseValueAndErrors(res, "contentEncoding", "base64", check.message, refs);
              break;
            }
            case "pattern:zod": {
              addPattern(res, zodPatterns.base64, check.message, refs);
              break;
            }
          }
          break;
        }
        case "nanoid": {
          addPattern(res, zodPatterns.nanoid, check.message, refs);
        }
        case "toLowerCase":
        case "toUpperCase":
        case "trim":
          break;
        default:
          /* @__PURE__ */ ((_) => {
          })(check);
      }
    }
  }
  return res;
}
function escapeLiteralCheckValue(literal, refs) {
  return refs.patternStrategy === "escape" ? escapeNonAlphaNumeric(literal) : literal;
}
var ALPHA_NUMERIC = new Set("ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvxyz0123456789");
function escapeNonAlphaNumeric(source) {
  let result = "";
  for (let i = 0; i < source.length; i++) {
    if (!ALPHA_NUMERIC.has(source[i])) {
      result += "\\";
    }
    result += source[i];
  }
  return result;
}
function addFormat(schema, value, message, refs) {
  if (schema.format || schema.anyOf?.some((x) => x.format)) {
    if (!schema.anyOf) {
      schema.anyOf = [];
    }
    if (schema.format) {
      schema.anyOf.push({
        format: schema.format,
        ...schema.errorMessage && refs.errorMessages && {
          errorMessage: { format: schema.errorMessage.format }
        }
      });
      delete schema.format;
      if (schema.errorMessage) {
        delete schema.errorMessage.format;
        if (Object.keys(schema.errorMessage).length === 0) {
          delete schema.errorMessage;
        }
      }
    }
    schema.anyOf.push({
      format: value,
      ...message && refs.errorMessages && { errorMessage: { format: message } }
    });
  } else {
    setResponseValueAndErrors(schema, "format", value, message, refs);
  }
}
function addPattern(schema, regex, message, refs) {
  if (schema.pattern || schema.allOf?.some((x) => x.pattern)) {
    if (!schema.allOf) {
      schema.allOf = [];
    }
    if (schema.pattern) {
      schema.allOf.push({
        pattern: schema.pattern,
        ...schema.errorMessage && refs.errorMessages && {
          errorMessage: { pattern: schema.errorMessage.pattern }
        }
      });
      delete schema.pattern;
      if (schema.errorMessage) {
        delete schema.errorMessage.pattern;
        if (Object.keys(schema.errorMessage).length === 0) {
          delete schema.errorMessage;
        }
      }
    }
    schema.allOf.push({
      pattern: stringifyRegExpWithFlags(regex, refs),
      ...message && refs.errorMessages && { errorMessage: { pattern: message } }
    });
  } else {
    setResponseValueAndErrors(schema, "pattern", stringifyRegExpWithFlags(regex, refs), message, refs);
  }
}
function stringifyRegExpWithFlags(regex, refs) {
  if (!refs.applyRegexFlags || !regex.flags) {
    return regex.source;
  }
  const flags = {
    i: regex.flags.includes("i"),
    m: regex.flags.includes("m"),
    s: regex.flags.includes("s")
    // `.` matches newlines
  };
  const source = flags.i ? regex.source.toLowerCase() : regex.source;
  let pattern = "";
  let isEscaped = false;
  let inCharGroup = false;
  let inCharRange = false;
  for (let i = 0; i < source.length; i++) {
    if (isEscaped) {
      pattern += source[i];
      isEscaped = false;
      continue;
    }
    if (flags.i) {
      if (inCharGroup) {
        if (source[i].match(/[a-z]/)) {
          if (inCharRange) {
            pattern += source[i];
            pattern += `${source[i - 2]}-${source[i]}`.toUpperCase();
            inCharRange = false;
          } else if (source[i + 1] === "-" && source[i + 2]?.match(/[a-z]/)) {
            pattern += source[i];
            inCharRange = true;
          } else {
            pattern += `${source[i]}${source[i].toUpperCase()}`;
          }
          continue;
        }
      } else if (source[i].match(/[a-z]/)) {
        pattern += `[${source[i]}${source[i].toUpperCase()}]`;
        continue;
      }
    }
    if (flags.m) {
      if (source[i] === "^") {
        pattern += `(^|(?<=[\r
]))`;
        continue;
      } else if (source[i] === "$") {
        pattern += `($|(?=[\r
]))`;
        continue;
      }
    }
    if (flags.s && source[i] === ".") {
      pattern += inCharGroup ? `${source[i]}\r
` : `[${source[i]}\r
]`;
      continue;
    }
    pattern += source[i];
    if (source[i] === "\\") {
      isEscaped = true;
    } else if (inCharGroup && source[i] === "]") {
      inCharGroup = false;
    } else if (!inCharGroup && source[i] === "[") {
      inCharGroup = true;
    }
  }
  try {
    new RegExp(pattern);
  } catch {
    console.warn(`Could not convert regex pattern at ${refs.currentPath.join("/")} to a flag-independent form! Falling back to the flag-ignorant source`);
    return regex.source;
  }
  return pattern;
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/record.js
function parseRecordDef(def, refs) {
  if (refs.target === "openAi") {
    console.warn("Warning: OpenAI may not support records in schemas! Try an array of key-value pairs instead.");
  }
  if (refs.target === "openApi3" && def.keyType?._def.typeName === ZodFirstPartyTypeKind.ZodEnum) {
    return {
      type: "object",
      required: def.keyType._def.values,
      properties: def.keyType._def.values.reduce((acc, key) => ({
        ...acc,
        [key]: parseDef(def.valueType._def, {
          ...refs,
          currentPath: [...refs.currentPath, "properties", key]
        }) ?? parseAnyDef(refs)
      }), {}),
      additionalProperties: refs.rejectedAdditionalProperties
    };
  }
  const schema = {
    type: "object",
    additionalProperties: parseDef(def.valueType._def, {
      ...refs,
      currentPath: [...refs.currentPath, "additionalProperties"]
    }) ?? refs.allowedAdditionalProperties
  };
  if (refs.target === "openApi3") {
    return schema;
  }
  if (def.keyType?._def.typeName === ZodFirstPartyTypeKind.ZodString && def.keyType._def.checks?.length) {
    const { type, ...keyType } = parseStringDef(def.keyType._def, refs);
    return {
      ...schema,
      propertyNames: keyType
    };
  } else if (def.keyType?._def.typeName === ZodFirstPartyTypeKind.ZodEnum) {
    return {
      ...schema,
      propertyNames: {
        enum: def.keyType._def.values
      }
    };
  } else if (def.keyType?._def.typeName === ZodFirstPartyTypeKind.ZodBranded && def.keyType._def.type._def.typeName === ZodFirstPartyTypeKind.ZodString && def.keyType._def.type._def.checks?.length) {
    const { type, ...keyType } = parseBrandedDef(def.keyType._def, refs);
    return {
      ...schema,
      propertyNames: keyType
    };
  }
  return schema;
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/map.js
function parseMapDef(def, refs) {
  if (refs.mapStrategy === "record") {
    return parseRecordDef(def, refs);
  }
  const keys = parseDef(def.keyType._def, {
    ...refs,
    currentPath: [...refs.currentPath, "items", "items", "0"]
  }) || parseAnyDef(refs);
  const values = parseDef(def.valueType._def, {
    ...refs,
    currentPath: [...refs.currentPath, "items", "items", "1"]
  }) || parseAnyDef(refs);
  return {
    type: "array",
    maxItems: 125,
    items: {
      type: "array",
      items: [keys, values],
      minItems: 2,
      maxItems: 2
    }
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/nativeEnum.js
function parseNativeEnumDef(def) {
  const object = def.values;
  const actualKeys = Object.keys(def.values).filter((key) => {
    return typeof object[object[key]] !== "number";
  });
  const actualValues = actualKeys.map((key) => object[key]);
  const parsedTypes = Array.from(new Set(actualValues.map((values) => typeof values)));
  return {
    type: parsedTypes.length === 1 ? parsedTypes[0] === "string" ? "string" : "number" : ["string", "number"],
    enum: actualValues
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/never.js
function parseNeverDef(refs) {
  return refs.target === "openAi" ? void 0 : {
    not: parseAnyDef({
      ...refs,
      currentPath: [...refs.currentPath, "not"]
    })
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/null.js
function parseNullDef(refs) {
  return refs.target === "openApi3" ? {
    enum: ["null"],
    nullable: true
  } : {
    type: "null"
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/union.js
var primitiveMappings = {
  ZodString: "string",
  ZodNumber: "number",
  ZodBigInt: "integer",
  ZodBoolean: "boolean",
  ZodNull: "null"
};
function parseUnionDef(def, refs) {
  if (refs.target === "openApi3")
    return asAnyOf(def, refs);
  const options = def.options instanceof Map ? Array.from(def.options.values()) : def.options;
  if (options.every((x) => x._def.typeName in primitiveMappings && (!x._def.checks || !x._def.checks.length))) {
    const types = options.reduce((types2, x) => {
      const type = primitiveMappings[x._def.typeName];
      return type && !types2.includes(type) ? [...types2, type] : types2;
    }, []);
    return {
      type: types.length > 1 ? types : types[0]
    };
  } else if (options.every((x) => x._def.typeName === "ZodLiteral" && !x.description)) {
    const types = options.reduce((acc, x) => {
      const type = typeof x._def.value;
      switch (type) {
        case "string":
        case "number":
        case "boolean":
          return [...acc, type];
        case "bigint":
          return [...acc, "integer"];
        case "object":
          if (x._def.value === null)
            return [...acc, "null"];
        case "symbol":
        case "undefined":
        case "function":
        default:
          return acc;
      }
    }, []);
    if (types.length === options.length) {
      const uniqueTypes = types.filter((x, i, a) => a.indexOf(x) === i);
      return {
        type: uniqueTypes.length > 1 ? uniqueTypes : uniqueTypes[0],
        enum: options.reduce((acc, x) => {
          return acc.includes(x._def.value) ? acc : [...acc, x._def.value];
        }, [])
      };
    }
  } else if (options.every((x) => x._def.typeName === "ZodEnum")) {
    return {
      type: "string",
      enum: options.reduce((acc, x) => [
        ...acc,
        ...x._def.values.filter((x2) => !acc.includes(x2))
      ], [])
    };
  }
  return asAnyOf(def, refs);
}
var asAnyOf = (def, refs) => {
  const anyOf = (def.options instanceof Map ? Array.from(def.options.values()) : def.options).map((x, i) => parseDef(x._def, {
    ...refs,
    currentPath: [...refs.currentPath, "anyOf", `${i}`]
  })).filter((x) => !!x && (!refs.strictUnions || typeof x === "object" && Object.keys(x).length > 0));
  return anyOf.length ? { anyOf } : void 0;
};

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/nullable.js
function parseNullableDef(def, refs) {
  if (["ZodString", "ZodNumber", "ZodBigInt", "ZodBoolean", "ZodNull"].includes(def.innerType._def.typeName) && (!def.innerType._def.checks || !def.innerType._def.checks.length)) {
    if (refs.target === "openApi3") {
      return {
        type: primitiveMappings[def.innerType._def.typeName],
        nullable: true
      };
    }
    return {
      type: [
        primitiveMappings[def.innerType._def.typeName],
        "null"
      ]
    };
  }
  if (refs.target === "openApi3") {
    const base2 = parseDef(def.innerType._def, {
      ...refs,
      currentPath: [...refs.currentPath]
    });
    if (base2 && "$ref" in base2)
      return { allOf: [base2], nullable: true };
    return base2 && { ...base2, nullable: true };
  }
  const base = parseDef(def.innerType._def, {
    ...refs,
    currentPath: [...refs.currentPath, "anyOf", "0"]
  });
  return base && { anyOf: [base, { type: "null" }] };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/number.js
function parseNumberDef(def, refs) {
  const res = {
    type: "number"
  };
  if (!def.checks)
    return res;
  for (const check of def.checks) {
    switch (check.kind) {
      case "int":
        res.type = "integer";
        addErrorMessage(res, "type", check.message, refs);
        break;
      case "min":
        if (refs.target === "jsonSchema7") {
          if (check.inclusive) {
            setResponseValueAndErrors(res, "minimum", check.value, check.message, refs);
          } else {
            setResponseValueAndErrors(res, "exclusiveMinimum", check.value, check.message, refs);
          }
        } else {
          if (!check.inclusive) {
            res.exclusiveMinimum = true;
          }
          setResponseValueAndErrors(res, "minimum", check.value, check.message, refs);
        }
        break;
      case "max":
        if (refs.target === "jsonSchema7") {
          if (check.inclusive) {
            setResponseValueAndErrors(res, "maximum", check.value, check.message, refs);
          } else {
            setResponseValueAndErrors(res, "exclusiveMaximum", check.value, check.message, refs);
          }
        } else {
          if (!check.inclusive) {
            res.exclusiveMaximum = true;
          }
          setResponseValueAndErrors(res, "maximum", check.value, check.message, refs);
        }
        break;
      case "multipleOf":
        setResponseValueAndErrors(res, "multipleOf", check.value, check.message, refs);
        break;
    }
  }
  return res;
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/object.js
function parseObjectDef(def, refs) {
  const forceOptionalIntoNullable = refs.target === "openAi";
  const result = {
    type: "object",
    properties: {}
  };
  const required = [];
  const shape = def.shape();
  for (const propName in shape) {
    let propDef = shape[propName];
    if (propDef === void 0 || propDef._def === void 0) {
      continue;
    }
    let propOptional = safeIsOptional(propDef);
    if (propOptional && forceOptionalIntoNullable) {
      if (propDef._def.typeName === "ZodOptional") {
        propDef = propDef._def.innerType;
      }
      if (!propDef.isNullable()) {
        propDef = propDef.nullable();
      }
      propOptional = false;
    }
    const parsedDef = parseDef(propDef._def, {
      ...refs,
      currentPath: [...refs.currentPath, "properties", propName],
      propertyPath: [...refs.currentPath, "properties", propName]
    });
    if (parsedDef === void 0) {
      continue;
    }
    result.properties[propName] = parsedDef;
    if (!propOptional) {
      required.push(propName);
    }
  }
  if (required.length) {
    result.required = required;
  }
  const additionalProperties = decideAdditionalProperties(def, refs);
  if (additionalProperties !== void 0) {
    result.additionalProperties = additionalProperties;
  }
  return result;
}
function decideAdditionalProperties(def, refs) {
  if (def.catchall._def.typeName !== "ZodNever") {
    return parseDef(def.catchall._def, {
      ...refs,
      currentPath: [...refs.currentPath, "additionalProperties"]
    });
  }
  switch (def.unknownKeys) {
    case "passthrough":
      return refs.allowedAdditionalProperties;
    case "strict":
      return refs.rejectedAdditionalProperties;
    case "strip":
      return refs.removeAdditionalStrategy === "strict" ? refs.allowedAdditionalProperties : refs.rejectedAdditionalProperties;
  }
}
function safeIsOptional(schema) {
  try {
    return schema.isOptional();
  } catch {
    return true;
  }
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/optional.js
var parseOptionalDef = (def, refs) => {
  if (refs.currentPath.toString() === refs.propertyPath?.toString()) {
    return parseDef(def.innerType._def, refs);
  }
  const innerSchema = parseDef(def.innerType._def, {
    ...refs,
    currentPath: [...refs.currentPath, "anyOf", "1"]
  });
  return innerSchema ? {
    anyOf: [
      {
        not: parseAnyDef(refs)
      },
      innerSchema
    ]
  } : parseAnyDef(refs);
};

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/pipeline.js
var parsePipelineDef = (def, refs) => {
  if (refs.pipeStrategy === "input") {
    return parseDef(def.in._def, refs);
  } else if (refs.pipeStrategy === "output") {
    return parseDef(def.out._def, refs);
  }
  const a = parseDef(def.in._def, {
    ...refs,
    currentPath: [...refs.currentPath, "allOf", "0"]
  });
  const b = parseDef(def.out._def, {
    ...refs,
    currentPath: [...refs.currentPath, "allOf", a ? "1" : "0"]
  });
  return {
    allOf: [a, b].filter((x) => x !== void 0)
  };
};

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/promise.js
function parsePromiseDef(def, refs) {
  return parseDef(def.type._def, refs);
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/set.js
function parseSetDef(def, refs) {
  const items = parseDef(def.valueType._def, {
    ...refs,
    currentPath: [...refs.currentPath, "items"]
  });
  const schema = {
    type: "array",
    uniqueItems: true,
    items
  };
  if (def.minSize) {
    setResponseValueAndErrors(schema, "minItems", def.minSize.value, def.minSize.message, refs);
  }
  if (def.maxSize) {
    setResponseValueAndErrors(schema, "maxItems", def.maxSize.value, def.maxSize.message, refs);
  }
  return schema;
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/tuple.js
function parseTupleDef(def, refs) {
  if (def.rest) {
    return {
      type: "array",
      minItems: def.items.length,
      items: def.items.map((x, i) => parseDef(x._def, {
        ...refs,
        currentPath: [...refs.currentPath, "items", `${i}`]
      })).reduce((acc, x) => x === void 0 ? acc : [...acc, x], []),
      additionalItems: parseDef(def.rest._def, {
        ...refs,
        currentPath: [...refs.currentPath, "additionalItems"]
      })
    };
  } else {
    return {
      type: "array",
      minItems: def.items.length,
      maxItems: def.items.length,
      items: def.items.map((x, i) => parseDef(x._def, {
        ...refs,
        currentPath: [...refs.currentPath, "items", `${i}`]
      })).reduce((acc, x) => x === void 0 ? acc : [...acc, x], [])
    };
  }
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/undefined.js
function parseUndefinedDef(refs) {
  return {
    not: parseAnyDef(refs)
  };
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/unknown.js
function parseUnknownDef(refs) {
  return parseAnyDef(refs);
}

// ../../node_modules/zod-to-json-schema/dist/esm/parsers/readonly.js
var parseReadonlyDef = (def, refs) => {
  return parseDef(def.innerType._def, refs);
};

// ../../node_modules/zod-to-json-schema/dist/esm/selectParser.js
var selectParser = (def, typeName, refs) => {
  switch (typeName) {
    case ZodFirstPartyTypeKind.ZodString:
      return parseStringDef(def, refs);
    case ZodFirstPartyTypeKind.ZodNumber:
      return parseNumberDef(def, refs);
    case ZodFirstPartyTypeKind.ZodObject:
      return parseObjectDef(def, refs);
    case ZodFirstPartyTypeKind.ZodBigInt:
      return parseBigintDef(def, refs);
    case ZodFirstPartyTypeKind.ZodBoolean:
      return parseBooleanDef();
    case ZodFirstPartyTypeKind.ZodDate:
      return parseDateDef(def, refs);
    case ZodFirstPartyTypeKind.ZodUndefined:
      return parseUndefinedDef(refs);
    case ZodFirstPartyTypeKind.ZodNull:
      return parseNullDef(refs);
    case ZodFirstPartyTypeKind.ZodArray:
      return parseArrayDef(def, refs);
    case ZodFirstPartyTypeKind.ZodUnion:
    case ZodFirstPartyTypeKind.ZodDiscriminatedUnion:
      return parseUnionDef(def, refs);
    case ZodFirstPartyTypeKind.ZodIntersection:
      return parseIntersectionDef(def, refs);
    case ZodFirstPartyTypeKind.ZodTuple:
      return parseTupleDef(def, refs);
    case ZodFirstPartyTypeKind.ZodRecord:
      return parseRecordDef(def, refs);
    case ZodFirstPartyTypeKind.ZodLiteral:
      return parseLiteralDef(def, refs);
    case ZodFirstPartyTypeKind.ZodEnum:
      return parseEnumDef(def);
    case ZodFirstPartyTypeKind.ZodNativeEnum:
      return parseNativeEnumDef(def);
    case ZodFirstPartyTypeKind.ZodNullable:
      return parseNullableDef(def, refs);
    case ZodFirstPartyTypeKind.ZodOptional:
      return parseOptionalDef(def, refs);
    case ZodFirstPartyTypeKind.ZodMap:
      return parseMapDef(def, refs);
    case ZodFirstPartyTypeKind.ZodSet:
      return parseSetDef(def, refs);
    case ZodFirstPartyTypeKind.ZodLazy:
      return () => def.getter()._def;
    case ZodFirstPartyTypeKind.ZodPromise:
      return parsePromiseDef(def, refs);
    case ZodFirstPartyTypeKind.ZodNaN:
    case ZodFirstPartyTypeKind.ZodNever:
      return parseNeverDef(refs);
    case ZodFirstPartyTypeKind.ZodEffects:
      return parseEffectsDef(def, refs);
    case ZodFirstPartyTypeKind.ZodAny:
      return parseAnyDef(refs);
    case ZodFirstPartyTypeKind.ZodUnknown:
      return parseUnknownDef(refs);
    case ZodFirstPartyTypeKind.ZodDefault:
      return parseDefaultDef(def, refs);
    case ZodFirstPartyTypeKind.ZodBranded:
      return parseBrandedDef(def, refs);
    case ZodFirstPartyTypeKind.ZodReadonly:
      return parseReadonlyDef(def, refs);
    case ZodFirstPartyTypeKind.ZodCatch:
      return parseCatchDef(def, refs);
    case ZodFirstPartyTypeKind.ZodPipeline:
      return parsePipelineDef(def, refs);
    case ZodFirstPartyTypeKind.ZodFunction:
    case ZodFirstPartyTypeKind.ZodVoid:
    case ZodFirstPartyTypeKind.ZodSymbol:
      return void 0;
    default:
      return /* @__PURE__ */ ((_) => void 0)(typeName);
  }
};

// ../../node_modules/zod-to-json-schema/dist/esm/parseDef.js
function parseDef(def, refs, forceResolution = false) {
  const seenItem = refs.seen.get(def);
  if (refs.override) {
    const overrideResult = refs.override?.(def, refs, seenItem, forceResolution);
    if (overrideResult !== ignoreOverride) {
      return overrideResult;
    }
  }
  if (seenItem && !forceResolution) {
    const seenSchema = get$ref(seenItem, refs);
    if (seenSchema !== void 0) {
      return seenSchema;
    }
  }
  const newItem = { def, path: refs.currentPath, jsonSchema: void 0 };
  refs.seen.set(def, newItem);
  const jsonSchemaOrGetter = selectParser(def, def.typeName, refs);
  const jsonSchema = typeof jsonSchemaOrGetter === "function" ? parseDef(jsonSchemaOrGetter(), refs) : jsonSchemaOrGetter;
  if (jsonSchema) {
    addMeta(def, refs, jsonSchema);
  }
  if (refs.postProcess) {
    const postProcessResult = refs.postProcess(jsonSchema, def, refs);
    newItem.jsonSchema = jsonSchema;
    return postProcessResult;
  }
  newItem.jsonSchema = jsonSchema;
  return jsonSchema;
}
var get$ref = (item, refs) => {
  switch (refs.$refStrategy) {
    case "root":
      return { $ref: item.path.join("/") };
    case "relative":
      return { $ref: getRelativePath(refs.currentPath, item.path) };
    case "none":
    case "seen": {
      if (item.path.length < refs.currentPath.length && item.path.every((value, index) => refs.currentPath[index] === value)) {
        console.warn(`Recursive reference detected at ${refs.currentPath.join("/")}! Defaulting to any`);
        return parseAnyDef(refs);
      }
      return refs.$refStrategy === "seen" ? parseAnyDef(refs) : void 0;
    }
  }
};
var addMeta = (def, refs, jsonSchema) => {
  if (def.description) {
    jsonSchema.description = def.description;
    if (refs.markdownDescription) {
      jsonSchema.markdownDescription = def.description;
    }
  }
  return jsonSchema;
};

// ../../node_modules/zod-to-json-schema/dist/esm/zodToJsonSchema.js
var zodToJsonSchema = (schema, options) => {
  const refs = getRefs(options);
  let definitions = typeof options === "object" && options.definitions ? Object.entries(options.definitions).reduce((acc, [name2, schema2]) => ({
    ...acc,
    [name2]: parseDef(schema2._def, {
      ...refs,
      currentPath: [...refs.basePath, refs.definitionPath, name2]
    }, true) ?? parseAnyDef(refs)
  }), {}) : void 0;
  const name = typeof options === "string" ? options : options?.nameStrategy === "title" ? void 0 : options?.name;
  const main = parseDef(schema._def, name === void 0 ? refs : {
    ...refs,
    currentPath: [...refs.basePath, refs.definitionPath, name]
  }, false) ?? parseAnyDef(refs);
  const title = typeof options === "object" && options.name !== void 0 && options.nameStrategy === "title" ? options.name : void 0;
  if (title !== void 0) {
    main.title = title;
  }
  if (refs.flags.hasReferencedOpenAiAnyType) {
    if (!definitions) {
      definitions = {};
    }
    if (!definitions[refs.openAiAnyTypeName]) {
      definitions[refs.openAiAnyTypeName] = {
        // Skipping "object" as no properties can be defined and additionalProperties must be "false"
        type: ["string", "number", "integer", "boolean", "array", "null"],
        items: {
          $ref: refs.$refStrategy === "relative" ? "1" : [
            ...refs.basePath,
            refs.definitionPath,
            refs.openAiAnyTypeName
          ].join("/")
        }
      };
    }
  }
  const combined = name === void 0 ? definitions ? {
    ...main,
    [refs.definitionPath]: definitions
  } : main : {
    $ref: [
      ...refs.$refStrategy === "relative" ? [] : refs.basePath,
      refs.definitionPath,
      name
    ].join("/"),
    [refs.definitionPath]: {
      ...definitions,
      [name]: main
    }
  };
  if (refs.target === "jsonSchema7") {
    combined.$schema = "http://json-schema.org/draft-07/schema#";
  } else if (refs.target === "jsonSchema2019-09" || refs.target === "openAi") {
    combined.$schema = "https://json-schema.org/draft/2019-09/schema#";
  }
  if (refs.target === "openAi" && ("anyOf" in combined || "oneOf" in combined || "allOf" in combined || "type" in combined && Array.isArray(combined.type))) {
    console.warn("Warning: OpenAI may not support schemas with unions as roots! Try wrapping it in an object property.");
  }
  return combined;
};

// src/argv.ts
var BOOLEAN_FLAGS = /* @__PURE__ */ new Set(["yes", "no-browser", "api-key", "pretty", "help", "version"]);
function parseArgv(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--") {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq > 0) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
        continue;
      }
      const name = a.slice(2);
      const next = argv[i + 1];
      if (!BOOLEAN_FLAGS.has(name) && next !== void 0 && !next.startsWith("--")) {
        flags[name] = next;
        i++;
      } else {
        flags[name] = true;
      }
      continue;
    }
    if (a === "-y") {
      flags.yes = true;
      continue;
    }
    positionals.push(a);
  }
  return { positionals, flags };
}
function flagString(flags, name) {
  const v = flags[name];
  return typeof v === "string" ? v : void 0;
}

// ../mcp-tools/dist/lib/api-client.js
import { createHash } from "node:crypto";
var STATUS_HINTS = {
  400: "Bad request",
  401: "Unauthorized (check your API key)",
  403: "Forbidden (wrong API key scope for this endpoint)",
  404: "Not found",
  409: "Conflict",
  422: "Refused (the request was well-formed; its CONTENT, or the number/account state, was not accepted \u2014 read `code`, it names which)",
  429: "Rate limited",
  500: "Server error",
  502: "Upstream provider error",
  503: "Service unavailable"
};
var ApiError = class extends Error {
  status;
  code;
  details;
  /** Raw parsed response body (object or string), when available. */
  body;
  /**
   * The refusal list the API sent at the TOP LEVEL of the error body, verbatim —
   * or `null` when the response carried none.
   *
   * ⛔ WHY THIS IS NOT JUST `body.validationErrors`. It already was: `body` has
   * always held the whole parsed payload. But `body` is not in {@link toJSON},
   * and `toJSON` is the only thing the model ever sees — so `POST
   * /v1/flows/{id}/json` answering 422 `FLOW_JSON_INVALID` reached a model as
   * `{error, status, code}` with prose that says "See validationErrors: the list
   * is Meta's own answer, untranslated" and NO validationErrors anywhere in the
   * payload. A model told to read a field that is not there cannot fix the
   * document; it retries the same JSON, or gives up. This field exists so
   * `toJSON` can emit it.
   *
   * ⚠️ It is NOT read out of `details`. The route puts it at the top level
   * (`{...FLOW_JSON_INVALID_BODY, validationErrors}`), beside `error`/`code`,
   * and `details` is a different slot used by other 422s
   * (`TEMPLATE_BUTTON_NOT_SUPPORTED`, `FLOW_TOKEN_NOT_ACCEPTED`).
   *
   * ⚠️ `null`, never `[]`, when the field is absent or is not an array — the
   * same rule (and the same reason) as `UnprocessableEntityError` in the SDK.
   * "Refused, and the list came back empty" must stay distinguishable from
   * "this error was never about a document at all", which is every other 422 on
   * this surface. `toJSON` therefore OMITS the key on `null` and emits it on
   * `[]`.
   *
   * ⚠️ Parsed for EVERY status, not only 422: the question it answers is "did
   * this response carry a refusal list?". Today the sole producer is the Flow
   * JSON upload (422), and the list is META'S OWN — it names the line and the
   * component it refused, its shape belongs to Meta, and Meta changes it
   * without telling us. Print it, do not branch on its internals.
   */
  validationErrors;
  constructor(args) {
    super(args.message);
    this.name = "ApiError";
    this.status = args.status;
    this.code = args.code;
    this.details = args.details;
    this.body = args.body;
    const list = args.body?.validationErrors;
    this.validationErrors = Array.isArray(list) ? list : null;
  }
  /**
   * The payload the model reads. ⛔ Anything omitted here is lost to the model,
   * whatever else the instance carries — see the class docblock. `body` stays
   * out on purpose (it duplicates `error`/`code` and can be an arbitrarily large
   * success-shaped object); the refusal list is lifted out of it instead.
   */
  toJSON() {
    return {
      error: this.message,
      status: this.status,
      ...this.code ? { code: this.code } : {},
      ...this.validationErrors !== null ? { validationErrors: this.validationErrors } : {},
      ...this.details !== void 0 ? { details: this.details } : {}
    };
  }
};
var ACCOUNT_KEY_PREFIX = "ps_account_";
var ACCOUNT_LEVEL_PATH = /^\/?v1\/workspaces(?:[/?]|$)/;
function missingWorkspaceError(apiKey, workspaceId, path2) {
  if (!apiKey?.startsWith(ACCOUNT_KEY_PREFIX) || workspaceId)
    return null;
  if (ACCOUNT_LEVEL_PATH.test(path2))
    return null;
  return new ApiError({
    message: "This connection uses an ACCOUNT key (ps_account_\u2026), which acts on many workspaces, and no workspace was chosen. Only the workspaces_* tools and docs_search work without one. To use any other tool, the user must add the x-workspace-id header to this MCP connection (or set PILOT_STATUS_WORKSPACE_ID on a self-hosted server) with a workspace id from workspaces_list, then reconnect. Alternatively, connect with that workspace's own ps_workspace_ key. Retrying the call unchanged will not help.",
    status: 400,
    code: "WORKSPACE_ID_REQUIRED"
  });
}
function buildUrl(baseUrl, path2, query) {
  const normalizedPath = path2.startsWith("/") ? path2 : `/${path2}`;
  const url = new URL(`${baseUrl}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === void 0 || value === null)
        continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}
var ApiClient = class _ApiClient {
  baseUrl;
  apiKey;
  apiKeyId;
  bearer;
  numberId;
  workspaceId;
  onBearerUnauthorized;
  defaultHeaders;
  fetchImpl;
  constructor(options) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.apiKeyId = options.apiKeyId;
    this.bearer = options.bearer;
    this.numberId = options.numberId;
    this.workspaceId = options.workspaceId;
    this.onBearerUnauthorized = options.onBearerUnauthorized;
    this.defaultHeaders = options.defaultHeaders;
    const f = options.fetchImpl ?? globalThis.fetch;
    if (typeof f !== "function") {
      throw new Error("No fetch implementation available. Use Node 18+ or pass fetchImpl.");
    }
    this.fetchImpl = f.bind(globalThis);
  }
  /**
   * Return a shallow clone of this client that attaches the given WhatsApp
   * number selector (`x-whatsapp-number-id`) to every request — so a single
   * tool call can scope tenant-wide credentials (OAuth token or tenant key)
   * to one number without mutating the shared client.
   */
  withNumber(numberId) {
    return new _ApiClient({
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      apiKeyId: this.apiKeyId,
      bearer: this.bearer,
      numberId,
      workspaceId: this.workspaceId,
      fetchImpl: this.fetchImpl,
      onBearerUnauthorized: this.onBearerUnauthorized,
      defaultHeaders: this.defaultHeaders
    });
  }
  /**
   * One-way fingerprint of WHO this client calls as: the credential (bearer or API key +
   * key id), the workspace selector and the number selector. Used to bind confirm tokens
   * (`lib/confirm-token.ts`) to the caller; it never exposes the credential itself.
   */
  confirmationPrincipal() {
    const material = JSON.stringify([
      this.bearer ? "bearer" : "key",
      this.bearer ?? this.apiKey ?? "",
      this.bearer ? "" : this.apiKeyId ?? "",
      this.workspaceId ?? "",
      this.numberId ?? ""
    ]);
    return createHash("sha256").update(material).digest("hex");
  }
  /** Build the URL + init for one call; throws the MISSING_API_KEY error. */
  prepare(method, path2, options) {
    const bearer = options.bearer ?? this.bearer;
    const apiKey = options.apiKey ?? this.apiKey;
    const apiKeyId = options.apiKeyId ?? this.apiKeyId;
    const numberId = options.numberId ?? this.numberId;
    const usingBearer = Boolean(bearer);
    if (!usingBearer && !apiKey) {
      throw new ApiError({
        message: "Missing credentials. Provide an OAuth bearer token, send an x-api-key header, or set PILOT_STATUS_API_KEY on the server.",
        status: 401,
        code: "MISSING_API_KEY"
      });
    }
    if (!usingBearer) {
      const missing = missingWorkspaceError(apiKey, this.workspaceId, path2);
      if (missing)
        throw missing;
    }
    const headers = {
      ...this.defaultHeaders,
      ...options.headers,
      accept: "application/json",
      "user-agent": "pilot-status-mcp-server"
    };
    if (usingBearer) {
      headers["authorization"] = `Bearer ${bearer}`;
    } else {
      if (apiKey)
        headers["x-api-key"] = apiKey;
      if (apiKey && apiKeyId)
        headers["x-api-key-id"] = apiKeyId;
      if (this.workspaceId)
        headers["x-workspace-id"] = this.workspaceId;
    }
    if (numberId)
      headers["x-whatsapp-number-id"] = numberId;
    const hasBody = options.body !== void 0 && method.toUpperCase() !== "GET";
    if (hasBody)
      headers["content-type"] = "application/json";
    return {
      url: buildUrl(this.baseUrl, path2, options.query),
      init: {
        method,
        headers,
        body: hasBody ? JSON.stringify(options.body) : void 0
      },
      usingBearer
    };
  }
  async send(method, path2, url, init) {
    try {
      return await this.fetchImpl(url, init);
    } catch (err) {
      throw new ApiError({
        message: `Network error calling ${method} ${path2}: ${err instanceof Error ? err.message : String(err)}`,
        status: 0,
        code: "NETWORK_ERROR"
      });
    }
  }
  static parse(text) {
    if (!text.length)
      return void 0;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  errorFor(res, parsed, usingBearer) {
    const bodyObj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : void 0;
    const upstreamMessage = typeof bodyObj?.error === "string" && bodyObj.error || typeof bodyObj?.message === "string" && bodyObj.message || typeof parsed === "string" && parsed || res.statusText || "Request failed";
    if (usingBearer && res.status === 401) {
      this.onBearerUnauthorized?.();
    }
    const hint = STATUS_HINTS[res.status] ?? `HTTP ${res.status}`;
    return new ApiError({
      message: `${hint}: ${upstreamMessage}`,
      status: res.status,
      code: typeof bodyObj?.code === "string" ? bodyObj.code : void 0,
      details: bodyObj?.details,
      body: parsed
    });
  }
  async request(method, path2, options = {}) {
    const { url, init, usingBearer } = this.prepare(method, path2, options);
    const res = await this.send(method, path2, url, init);
    const parsed = _ApiClient.parse(await res.text());
    if (!res.ok)
      throw this.errorFor(res, parsed, usingBearer);
    return parsed;
  }
  /**
   * GET a BINARY resource and return only its metadata (headers), discarding the bytes:
   * the body stream is cancelled unread. Errors take the same path as {@link request}
   * (the error body is small JSON, so it IS read).
   *
   * ⛔ For tools whose payload must never reach a model's context — e.g. a call
   * recording that speaks a credential. Not HEAD: the backend routes define GET only.
   */
  async getBinaryMeta(path2, options = {}) {
    const { url, init, usingBearer } = this.prepare("GET", path2, options);
    const res = await this.send("GET", path2, url, init);
    if (!res.ok) {
      throw this.errorFor(res, _ApiClient.parse(await res.text()), usingBearer);
    }
    await res.body?.cancel().catch(() => void 0);
    const length = Number(res.headers.get("content-length"));
    const disposition = res.headers.get("content-disposition");
    const fileName = disposition ? /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? null : null;
    return {
      url,
      contentType: res.headers.get("content-type"),
      contentLength: res.headers.has("content-length") && Number.isFinite(length) ? length : null,
      fileName
    };
  }
  get(path2, options = {}) {
    return this.request("GET", path2, options);
  }
  post(path2, options = {}) {
    return this.request("POST", path2, options);
  }
  put(path2, options = {}) {
    return this.request("PUT", path2, options);
  }
  patch(path2, options = {}) {
    return this.request("PATCH", path2, options);
  }
  delete(path2, options = {}) {
    return this.request("DELETE", path2, options);
  }
};

// ../mcp-tools/dist/tools/types.js
function defineTool(def) {
  return def;
}
function pickQuery(args, keys) {
  const out = {};
  for (const key of keys) {
    const value = args[key];
    if (value === void 0 || value === null)
      continue;
    out[key] = value;
  }
  return out;
}
var zBool = external_exports.union([external_exports.boolean(), external_exports.enum(["true", "false", "1", "0"])]).transform((v) => v === true || v === "true" || v === "1");

// ../mcp-tools/dist/tools/shared.js
var isoDateTime = external_exports.string().describe("ISO-8601 date-time, e.g. 2026-06-27T00:00:00Z");
var UTC_NOTE = " All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.";
var paginationShape = {
  page: external_exports.number().int().min(1).optional().describe("1-based page number"),
  pageSize: external_exports.number().int().min(1).max(200).optional().describe("items per page (max 200)")
};
var dateRangeShape = {
  startDate: isoDateTime.optional().describe("inclusive lower bound (ISO-8601)"),
  endDate: isoDateTime.optional().describe("inclusive upper bound (ISO-8601)")
};
var OAUTH_SECRET_OWNER_NOTE = " OWNER-ONLY OVER OAUTH: with an OAuth/MCP connection, revealing or creating an API key works only while the connected user is the workspace OWNER, checked live on every call (a demotion after connecting takes effect at once); any other role gets 403 OAUTH_SECRET_REQUIRES_OWNER \u2014 tell the user only the workspace owner can do it. Every such reveal/creation is recorded in the workspace's audit log (who, which app, what, when, IP \u2014 never the value). A classic ps_ API key is not affected by this rule.";
var OAUTH_SECRET_AUDIT_NOTE = " AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP \u2014 never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE.";

// ../mcp-tools/dist/tools/messages.js
var AUDIO_DATA_URI_REFUSED_CODE = "MCP_AUDIO_URL_REQUIRED";
var AUDIO_MEDIA_TYPES = /* @__PURE__ */ new Set(["audio", "voice"]);
function assertAudioMediaIsUrl(args) {
  const media = typeof args.media === "string" ? args.media.trim() : "";
  if (!/^data:/i.test(media))
    return;
  const mediaType = typeof args.mediaType === "string" ? args.mediaType.toLowerCase() : "";
  if (!AUDIO_MEDIA_TYPES.has(mediaType) && !/^data:audio\//i.test(media))
    return;
  throw new ApiError({
    message: "Audio and voice media must be a public http(s) URL to a real audio file; data URIs (base64) are not accepted for audio through MCP. Never generate or fabricate audio bytes. | \xC1udio e mensagem de voz precisam ser uma URL http(s) p\xFAblica de um arquivo de \xE1udio real; data URI (base64) n\xE3o \xE9 aceito para \xE1udio pelo MCP. Nunca gere nem invente bytes de \xE1udio.",
    status: 400,
    code: AUDIO_DATA_URI_REFUSED_CODE
  });
}
var buttonSchema = external_exports.object({
  type: external_exports.enum([
    "QUICK_REPLY",
    "URL",
    "PHONE_NUMBER",
    "COPY_CODE",
    "reply",
    "url",
    "call",
    "copy"
  ]).describe("button type"),
  text: external_exports.string().optional(),
  url: external_exports.string().url().optional(),
  phone_number: external_exports.string().optional(),
  copyCode: external_exports.string().optional(),
  id: external_exports.string().optional()
}).passthrough();
var messagesSend = defineTool({
  name: "messages_send",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  countsAsSend: true,
  description: 'Send a WhatsApp message via POST /v1/messages/send. Provide exactly one destination (destinationNumber, groupId, or newsletterId) and exactly one send mode: templateId (approved template), text (free-form), or direct media (media + mediaType, no templateId/text). mediaType "audio" arrives as an audio FILE on official (Meta Cloud API) numbers and as a voice note (PTT) on unofficial numbers. mediaType "voice" arrives as a voice note (PTT) on all numbers \u2014 use it for voice messages. For audio and voice, `media` MUST be a public http(s) URL to a real audio file: never generate or fabricate base64 audio \u2014 a data URI with mediaType audio/voice (or any data:audio/* media) is refused with 400 ' + AUDIO_DATA_URI_REFUSED_CODE + " before sending. Number-scoped API key required.",
  inputSchema: {
    templateId: external_exports.string().optional().describe("Template id or name (mutually exclusive with text)"),
    text: external_exports.string().optional().describe("Free-form message text (mutually exclusive with templateId)"),
    destinationNumber: external_exports.string().optional().describe("Recipient phone in E.164 digits"),
    groupId: external_exports.string().optional().describe("WhatsApp group JID (\u2026@g.us). Works for unofficial and Meta Cloud API numbers (for Meta, the pseudo-JID <META_GROUP_ID>@g.us)."),
    newsletterId: external_exports.string().optional().describe("WhatsApp newsletter channel id (\u2026@newsletter)"),
    variables: external_exports.record(external_exports.string()).optional().describe("Template variable substitutions: one entry per key in the template's `variables` (templates_list). A dynamic button whose placeholder is numeric (templates authored in Meta's console) is filled as `button_<N>`, N = the button's 1-based position, with only the variable part of the URL."),
    media: external_exports.string().optional().describe("Media as a public http(s) URL, or a base64 data URI (e.g. data:image/png;base64,...) ONLY for a file the user actually attached. For mediaType `audio`/`voice` it MUST be a public http(s) URL to a real audio file: data URIs are not accepted for audio or voice, and never generate or fabricate base64 audio. Pair with mediaType. Works alongside a templateId, or standalone (direct media send) without templateId/text."),
    mediaType: external_exports.enum(["image", "video", "document", "audio", "voice", "sticker"]).optional().describe("Media kind. `audio` = audio file on official (Meta) numbers, voice note on unofficial numbers; `voice` = voice note on all numbers. `audio` and `voice` are direct media sends only (no templateId), and `audio` takes no caption. `sticker` is a direct media send only (no templateId, no caption) and the file must be image/webp \u2014 static up to 100 KB, animated up to 500 KB."),
    mediaFilename: external_exports.string().optional().describe('File name the recipient sees for a DOCUMENT (e.g. "invoice-1234.pdf"), 1\u2013240 chars after trimming; `/` and `\\` become `_`. Valid on a direct media send with mediaType `document`, or on a templateId send whose approved template has a DOCUMENT header (with or without per-send media; if mediaType is given it must be `document`). Any other header type is rejected with 422 MEDIA_FILENAME_REQUIRES_DOCUMENT_HEADER.'),
    buttons: external_exports.array(buttonSchema).min(1).max(3).optional(),
    list: external_exports.object({
      buttonText: external_exports.string().max(20).describe("Label of the button that opens the list (max 20 chars)"),
      sections: external_exports.array(external_exports.object({
        title: external_exports.string().max(24).optional(),
        rows: external_exports.array(external_exports.object({
          id: external_exports.string().max(200).optional(),
          title: external_exports.string().max(24),
          description: external_exports.string().max(72).optional()
        })).min(1)
      })).min(1).max(10)
    }).optional().describe("Interactive single-select list (requires text as the body; max 10 rows total across sections; mutually exclusive with templateId, buttons, and direct media). Works on Meta and unofficial numbers."),
    header: external_exports.object({
      type: external_exports.enum(["text", "image", "video", "document"]),
      content: external_exports.string()
    }).optional().describe("Free-form header (requires buttons)"),
    footer: external_exports.string().max(60).optional(),
    deliverAt: external_exports.string().optional().describe("Schedule send time (ISO-8601)"),
    deliverUntil: external_exports.string().optional().describe("Drop the message if not sent by this time (ISO-8601)"),
    /** @deprecated Labels were removed (2026-11-27): accepted and ignored by the API. */
    labels: external_exports.array(external_exports.string()).max(50).optional().describe("Deprecated: ignored. Labels were removed."),
    marketingOptions: external_exports.object({ aiRewriteEnabled: zBool.optional() }).optional(),
    markRead: zBool.optional().describe("Meta Cloud API numbers only: whether this send shows the 'typing' indicator AND marks the contact's last inbound message read (blue ticks). The two are inseparable \u2014 the Cloud API only allows typing as part of a read receipt. Defaults to the number's `markReadOnSend` setting (true). Pass false so a human still sees the chat unread after an AI reply (and do not call messages_typing, which also marks read). No effect on unofficial numbers: sending never marks read there; read-on-arrival is the number's `readMessages` setting."),
    idempotencyKey: external_exports.string().min(1).max(255).optional().describe("Optional, sent as the Idempotency-Key header: any unique string up to 255 chars. Within 24 h, retrying with the SAME key and the same body returns the first accepted response without sending again; the same key with a different body is 409 IDEMPOTENCY_KEY_REUSED; while the first call still runs it is 409 IDEMPOTENCY_KEY_IN_USE. Derive it from what makes the send unique (e.g. order id + recipient) so a re-run never duplicates.")
  },
  handler: async (client, args) => {
    assertAudioMediaIsUrl(args);
    const { idempotencyKey, ...body } = args;
    return client.post("/v1/messages/send", {
      body,
      ...idempotencyKey ? { headers: { "Idempotency-Key": String(idempotencyKey) } } : {}
    });
  }
});
var messageGet = defineTool({
  name: "message_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Fetch a single message's status and metadata via GET /v1/messages/{id}. The id may be the internal message id, the correlationId, OR the provider message id (externalMessageId / Meta wamid) \u2014 any of the three resolves. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Internal message id, correlationId, or provider id (externalMessageId/wamid)")
  },
  handler: (client, args) => client.get(`/v1/messages/${encodeURIComponent(String(args.id))}`)
});
var messagesList = defineTool({
  name: "messages_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List message logs (sent and received) for the key's WhatsApp number via GET /v1/messages, ordered newest first, with filters: status (CSV), direction (in|out), startDate/endDate (ISO-8601), search (phone in any format or template name), templateId (id or name) and window (24h service-window state at send time). Returns { data, page, pageSize, total, totalPages }; each message carries status, errorCode/errorMessage, origin, serviceWindowOpenAtSend and the createdAt/sentAt/deliveredAt/readAt timeline. Use message_get for one message. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {
    ...paginationShape,
    pageSize: external_exports.number().int().min(1).max(100).optional().describe("items per page (max 100)"),
    status: external_exports.string().optional().describe("Comma-separated statuses to include: QUEUED, SENT, DELIVERED, READ, FAILED, CANCELED"),
    direction: external_exports.enum(["in", "out"]).optional().describe('"in" = received, "out" = sent'),
    ...dateRangeShape,
    search: external_exports.string().optional().describe("Phone number (any format) or template name to search for"),
    templateId: external_exports.string().optional().describe("Filter by template id or name"),
    window: external_exports.enum(["open", "closed"]).optional().describe("24h service-window state at send time (open|closed)")
  },
  handler: (client, args) => client.get("/v1/messages", {
    query: pickQuery(args, [
      "page",
      "pageSize",
      "status",
      "direction",
      "startDate",
      "endDate",
      "search",
      "templateId",
      "window"
    ])
  })
});
var messagesCancel = defineTool({
  name: "messages_cancel",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Cancel one or more scheduled (not-yet-sent) messages via DELETE /v1/messages/cancel. Number-scoped API key required.",
  inputSchema: {
    messageIds: external_exports.array(external_exports.string().min(1)).min(1).max(100).describe("Message ids to cancel (1\u2013100)")
  },
  handler: (client, args) => client.delete("/v1/messages/cancel", {
    body: { messageIds: args.messageIds }
  })
});
var messagesGroup = defineTool({
  name: "messages_group",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List stored group messages via GET /v1/messages/group, ordered newest first. Supports startDate/endDate (ISO-8601) and page/pageSize. Returns empty when the number's privacy mode is RELAY_ONLY. Each inbound message includes a `media` object { provider, id, url, mimeType, fileName }: on META numbers `media.id` is set \u2014 feed it to the media_get tool to download the bytes; on Evolution (EVO/EVO_GO) numbers `media.url` is a direct download link (META media is also mirrored to `url`; Evolution has no `id`)." + UTC_NOTE,
  inputSchema: {
    ...dateRangeShape,
    ...paginationShape
  },
  handler: (client, args) => client.get("/v1/messages/group", {
    query: pickQuery(args, ["startDate", "endDate", "page", "pageSize"])
  })
});
var messagesUnread = defineTool({
  name: "messages_unread",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List unread inbound messages via GET /v1/messages/unread. `total` is the true unread count (the same the dashboard shows, from the conversation unread counters); the messages are the latest unread inbound per conversation (at most 100 per conversation), newest first. Paginate with `cursor`: pass the previous response's `nextCursor` (null = last page); page/pageSize still work. To check whether anything new arrived, call messages_unread_counts instead \u2014 it is far cheaper \u2014 and only then fetch messages with a small pageSize. Do not start a new call while the previous one is still running. Returns empty when the number's privacy mode is RELAY_ONLY. Each inbound message includes a `media` object { provider, id, url, mimeType, fileName }: on META numbers `media.id` is set \u2014 feed it to the media_get tool to download the bytes; on Evolution (EVO/EVO_GO) numbers `media.url` is a direct download link (META media is also mirrored to `url`; Evolution has no `id`)." + UTC_NOTE,
  inputSchema: {
    ...paginationShape,
    cursor: external_exports.string().min(1).max(512).optional().describe("Keyset cursor: the `nextCursor` of the previous response. Do not combine with page > 1")
  },
  handler: (client, args) => client.get("/v1/messages/unread", {
    query: pickQuery(args, ["page", "pageSize", "cursor"])
  })
});
var messagesUnreadCounts = defineTool({
  name: "messages_unread_counts",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Unread inbound count PER NUMBER in ONE call via GET /v1/messages/unread/counts \u2014 use it instead of calling messages_unread once per number. Omit whatsappNumberIds for every number the credential can see. Each `total` equals messages_unread's `total` for that number. Returns { byNumber: [{ whatsappNumberId, number, displayName, total }], total }.",
  inputSchema: {
    whatsappNumberIds: external_exports.array(external_exports.string().min(1)).min(1).max(100).optional().describe("Number ids from numbers_list (max 100); omit for all visible numbers")
  },
  handler: (client, args) => {
    const ids = args.whatsappNumberIds;
    return client.get("/v1/messages/unread/counts", {
      query: ids && ids.length > 0 ? { whatsappNumberIds: ids.join(",") } : {}
    });
  }
});
var messagesMarkRead = defineTool({
  name: "messages_mark_read",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Send a WhatsApp read receipt (double blue tick) for a contact's LAST inbound message via POST /v1/messages/read \u2014 marks that message and every earlier one read WITHOUT sending a message. Number-scoped API key required. Best-effort: returns { ok, acked }; `acked` is false when there is no inbound message to confirm (empty thread) or the number's privacy mode is RELAY_ONLY (reason is surfaced in the response).",
  inputSchema: {
    to: external_exports.string().min(1).describe("Destination phone in E.164 or bare digits \u2014 the contact whose messages to mark read")
  },
  handler: (client, args) => client.post("/v1/messages/read", { body: { to: args.to } })
});
var messagesTyping = defineTool({
  name: "messages_typing",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Show a live 'typing' (digitando) / 'recording' (gravando) indicator to a contact via POST /v1/messages/typing, WITHOUT sending a message. Number-scoped API key required. `state` defaults to 'typing'. The indicator auto-clears when a message is sent, or after a provider timeout (~25s on Meta). META numbers: 'recording' is shown as 'typing' (the Cloud API has no recording variant), 'paused' is a no-op, and typing needs a recent inbound message to attach to. On META, typing is part of a read receipt: it also marks the contact's last inbound message read (blue ticks) \u2014 skip it to keep the chat unread. Evolution numbers relay composing/recording/paused natively. Returns { ok, sent, provider, effectiveState, note? }.",
  inputSchema: {
    to: external_exports.string().min(1).describe("Destination phone in E.164 or bare digits"),
    state: external_exports.enum(["typing", "recording", "paused"]).optional().describe("Indicator to show; defaults to 'typing'")
  },
  handler: (client, args) => client.post("/v1/messages/typing", {
    body: { to: args.to, ...args.state ? { state: args.state } : {} }
  })
});
var messagesHistory = defineTool({
  name: "messages_history",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Read the CONVERSATION history of the key's WhatsApp number via GET /v1/messages/history, newest first. Serves every provider (Evolution GO/v2 and Meta Cloud API alike) and covers both directions, including messages imported from the device on connect.\nDiffers from messages_list: that one lists SENT-message logs and their delivery status; this one is the chat thread itself. Filter by `startDate`/`endDate` (ISO-8601) over the provider timestamp \u2014 i.e. when the message actually happened, not when we ingested it. This is the right way to fetch old messages; the webhook does not replay history by default.\nReturns { messages, total, page, pageSize, totalPages }. Rows covered by the number's PII policy come back with content/media/peer nulled and `redacted: true` \u2014 the envelope is kept. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {
    ...dateRangeShape,
    ...paginationShape,
    pageSize: external_exports.number().int().min(1).max(100).optional().describe("items per page (default 30, max 100)")
  },
  handler: (client, args) => client.get("/v1/messages/history", {
    query: pickQuery(args, ["startDate", "endDate", "page", "pageSize"])
  })
});
var messageTools = [
  messagesSend,
  messageGet,
  messagesList,
  messagesHistory,
  messagesCancel,
  messagesGroup,
  messagesUnread,
  messagesUnreadCounts,
  messagesMarkRead,
  messagesTyping
];

// ../mcp-tools/dist/tools/stories.js
var STORY_FONTS = [
  "system",
  "system_text",
  "script",
  "system_bold",
  "morningbreeze",
  "calistoga",
  "exo2",
  "courier"
];
var hexColor = external_exports.string().regex(/^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, "expected #RRGGBB or #AARRGGBB");
var storiesSend = defineTool({
  name: "stories_send",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: 'Post a WhatsApp status (story) via POST /v1/stories: text (with background color, text color and font), image or video. Only works on CONNECTED Evolution Go numbers \u2014 not on Meta (official, Cloud API) numbers (400 NOT_SUPPORTED_FOR_META) nor other providers (400 NOT_SUPPORTED_FOR_PROVIDER); a disconnected number is 409 WHATSAPP_INSTANCE_NOT_CONNECTED. Charges 1 message, whatever the number of recipients. Without `recipients` it goes to the phone\'s status privacy audience (the contacts the phone\'s status privacy setting allows); with `recipients` only those numbers see it. Pass `deliverAt` to schedule it for later (charged only when it goes out; cancel with story_delete before then). Returns 202 {id, status, type, recipients, deliverAt} (recipients = "explicit" or "privacy"; deliverAt = ISO time or null when immediate); follow with story_get. The outcome also reaches your webhook as `message.sent` / `message.failed` with `type: "story"`. A role without permission gets 403 PERMISSION_DENIED. Number-scoped API key required.',
  inputSchema: {
    type: external_exports.enum(["text", "image", "video"]).describe("Story kind"),
    text: external_exports.string().min(1).max(700).optional().describe("Story text (1\u2013700 chars) \u2014 required when type is `text`, only for `text`"),
    backgroundColor: hexColor.optional().describe("Background color #RRGGBB/#AARRGGBB, only for `text` (default #128C7E)"),
    textColor: hexColor.optional().describe("Text color #RRGGBB/#AARRGGBB, only for `text` (default #FFFFFF, or black/white by the background's luminance when only backgroundColor is given)"),
    font: external_exports.enum(STORY_FONTS).optional().describe("Font NAME, only for `text` (default `system`); numbers are rejected"),
    mediaUrl: external_exports.string().optional().describe("Public https URL of the image/video \u2014 required for `image`/`video` (the only way to pass media); up to 100 MiB"),
    caption: external_exports.string().max(1024).optional().describe("Caption for image/video (max 1024 chars); not for `text`"),
    recipients: external_exports.array(external_exports.string().min(1)).min(1).max(5e3).optional().describe("Who sees the story: 1\u20135000 phone numbers in E.164 digits WITHOUT `+` (e.g. 5511999999999); more than 5000 is 400. Omit to use the phone's status privacy audience."),
    deliverAt: external_exports.string().optional().describe("Schedule the story (ISO-8601, e.g. 2026-11-12T13:00:00-03:00): the offset is normalized to UTC (Z), a time without zone is read as UTC; an invalid value is 400 VALIDATION_ERROR; a past/now time sends immediately; no maximum ahead. The mediaUrl is downloaded at SEND time, so it must still be reachable then (otherwise the story fails with message.failed). No deliverUntil for stories."),
    idempotencyKey: external_exports.string().min(1).max(255).optional().describe("Optional, sent as the Idempotency-Key header: any unique string up to 255 chars. Retrying with the SAME key and body returns the first accepted response without posting again.")
  },
  handler: async (client, args) => {
    const { idempotencyKey, ...body } = args;
    return client.post("/v1/stories", {
      body,
      ...idempotencyKey ? { headers: { "Idempotency-Key": String(idempotencyKey) } } : {}
    });
  }
});
var storyGet = defineTool({
  name: "story_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get one story via GET /v1/stories/{id}: type, status (QUEUED/SENT/FAILED/CANCELED\u2026), caption, recipientsMode (explicit/privacy), recipientCount, the effective recipients list (null while QUEUED or when redacted by PII retention), createdAt, deliverAt (scheduled time, null when sent immediately), sentAt, revokedAt, errorMessage (public reason of a FAILED story) and errorCode (e.g. MEDIA_DOWNLOAD_FAILED) \u2014 both null when not failed. CANCELED = a scheduled story canceled with story_delete before it went out (not charged). An id that is not a story is 404. Number-scoped API key required.",
  inputSchema: {
    id: external_exports.string().min(1).describe("Story id returned by stories_send")
  },
  handler: (client, args) => client.get(`/v1/stories/${encodeURIComponent(String(args.id))}`)
});
var storyDelete = defineTool({
  name: "story_delete",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Cancel or revoke a story via DELETE /v1/stories/{id}. A SCHEDULED story (QUEUED with a future deliverAt) is canceled: 200 {id, canceledAt}, status becomes CANCELED and it is never charged. A QUEUED story already due is 409 STORY_NOT_REVOCABLE (retry once it is SENT). A story already sent (SENT, DELIVERED, READ or PLAYED) and not yet revoked is revoked (removed from the recipients' phones) within 24 h of sentAt: 200 {id, revokedAt}; after 24 h it is 410 STORY_EXPIRED (WhatsApp already removed it); other states are 409 STORY_NOT_REVOCABLE. Not charged. Number-scoped API key required.",
  inputSchema: {
    id: external_exports.string().min(1).describe("Story id returned by stories_send")
  },
  handler: (client, args) => client.delete(`/v1/stories/${encodeURIComponent(String(args.id))}`)
});
var storyTools = [storiesSend, storyGet, storyDelete];

// ../mcp-tools/dist/tools/conversations.js
var conversationsList = defineTool({
  name: "conversations_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List conversations for the key's WhatsApp number via GET /v1/conversations, ordered by last message. Supports startDate/endDate (ISO-8601, filter by last-message time) and page/pageSize. Returns empty when the number's privacy mode is RELAY_ONLY; respects the STORE_X_DAYS retention window. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {
    ...dateRangeShape,
    ...paginationShape
  },
  handler: (client, args) => client.get("/v1/conversations", {
    query: pickQuery(args, ["startDate", "endDate", "page", "pageSize"])
  })
});
var conversationTools = [conversationsList];

// ../mcp-tools/dist/tools/referrals.js
var AD_NAMES_NOTE = " Ad NAMES: rows also carry `adName`, `adsetName`, `campaignName`, `adsetId`, `campaignId` and `namesResolvedAt`, resolved from Meta's Marketing API and cached \u2014 nested inside `referral` on referrals_list, top-level on each `ads[]` entry of referrals_summary, so a name read at the wrong level looks absent when it is not. When a name is FILLED, use it \u2014 name the campaign in your answer instead of the raw id. When it is null, never invent or guess a campaign name: refer to the ad by `sourceId`, or by the `headline`/`sourceUrl` Meta sends with the click. `namesResolvedAt` is what tells you WHY a name is missing, and its three states need different answers: (a) null = we NEVER RESOLVED this ad \u2014 normally the advertiser has not shared their ad account with Pilot Status yet (or the click just arrived); the fix is for them to add the Pilot Status business PORTFOLIO as a partner with `ads_read` ('view performance') on that ad account in Meta Business Manager, after which the names fill in on their own; (b) set WITH names = resolved, and those names are a SNAPSHOT taken at that instant; (c) set WITHOUT names = we DID ask and Meta returned nothing \u2014 the ad was DELETED, or the grant is still missing or was revoked; do not report this as 'not resolved yet' and do not promise it will resolve, say the ad is unreachable and suggest checking whether it still exists. `sourceId` remains the OPAQUE but STABLE identity of the ad: names are EDITABLE in Meta and can differ between two calls, so never group, key or match ads by name, and never treat a renamed campaign as a new one.";
var referralsList = defineTool({
  name: "referrals_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List inbound messages that arrived from a Click-to-WhatsApp (CTWA) ad or post via GET /v1/referrals, newest first. Use this to answer 'which ad did this lead come from'. Meta attaches the origin to the FIRST message of a conversation only and never repeats it, so each result amounts to one conversation started by that ad. In practice only official-API (Meta) numbers have referrals. Filter with sourceId, sourceType ('ad'|'post'), startDate/endDate and page/pageSize. Number-scoped API key required." + AD_NAMES_NOTE + " Privacy: on a redacted row the ad identity and the resolved names survive \u2014 they label the advertiser's own account, not a person \u2014 while ctwaClid, headline and body come back null with redacted:true." + UTC_NOTE,
  inputSchema: {
    sourceId: external_exports.string().min(1).optional().describe("restrict to a single ad/post id (e.g. 120249828053880703)"),
    sourceType: external_exports.enum(["ad", "post"]).optional().describe("restrict to paid ads or organic posts"),
    ...dateRangeShape,
    ...paginationShape
  },
  handler: (client, args) => client.get("/v1/referrals", {
    query: pickQuery(args, [
      "sourceId",
      "sourceType",
      "startDate",
      "endDate",
      "page",
      "pageSize"
    ])
  })
});
var referralsSummary = defineTool({
  name: "referrals_summary",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Aggregate Click-to-WhatsApp traffic per ad via GET /v1/referrals/summary, ordered by conversation count descending. Use this to answer 'which of my ads bring the most conversations'. IMPORTANT when reporting these numbers: `conversations` counts DISTINCT conversations (the lead count) and `messages` counts messages \u2014 two messages in one conversation are 1 conversation and 2 messages, so never present `messages` as the number of leads. `lastHeadline`/`lastSourceUrl` come from the newest message for that ad, because ad copy can be edited. The list is capped at 200 ads: when `truncated` is true the answer is PARTIAL and you must say so and suggest a narrower startDate/endDate. Number-scoped API key required." + AD_NAMES_NOTE + " Privacy: on a RELAY_ONLY number the counts and the resolved names stay correct and only lastSourceUrl/lastHeadline are null." + UTC_NOTE,
  inputSchema: {
    ...dateRangeShape
  },
  handler: (client, args) => client.get("/v1/referrals/summary", {
    query: pickQuery(args, ["startDate", "endDate"])
  })
});
var referralTools = [referralsList, referralsSummary];

// ../mcp-tools/dist/tools/leads.js
var LEAD_FIELDS_NOTE = " Each lead carries `id`, `leadgenId` (Meta's id, globally unique), `pageId`/`pageName`, `formId`/`formName`, `adId`, `adName`, `adsetName`, `campaignName`, `platform` ('fb' = Facebook, 'ig' = Instagram, or null), `isOrganic`, `createdAt` (when the person submitted the form on Meta, not when we stored it), `fullName`, `email`, `phone` (as the person typed it), `fields` (every answer as {key, label, values}), `consentGiven`, `conversationId` (the WhatsApp conversation with this person, when one exists), `autoSendStatus` ('none'|'pending'|'sent'|'skipped'|'failed') with `autoSendReason`, `source` ('webhook' = received live, 'backfill' = imported from the form afterwards) and `redacted`. CONSENT: `consentGiven` has three states and they mean different things: true = the person ticked the WhatsApp consent checkbox; false = they explicitly left it unticked; null = UNKNOWN (the form has no consent checkbox configured, or it was not answered) \u2014 never report null as a refusal nor as consent. AD NAMES: `adName`, `adsetName` and `campaignName` are resolved from Meta and may be null (organic lead, ad account not shared with Pilot Status, or not resolved yet). When a name is null, never invent or guess a campaign name: refer to the ad by `adId`. PRIVACY: a redacted lead (redacted:true, e.g. a RELAY_ONLY number) still exists and still counts, but `fullName`, `email` and `phone` come back null and `fields` empty \u2014 say the personal data is unavailable instead of describing the form as blank.";
var leadsList = defineTool({
  name: "leads_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List leads captured from Meta Lead Ads Instant Forms (Facebook/Instagram) via GET /v1/leads, newest first. Leads arrive only from Facebook Pages linked to the key's WhatsApp number in the Pilot Status panel. Use this to answer 'which leads did my form/ad bring'. Filter with formId, adId, pageId, startDate/endDate (on the lead's Meta creation time) and page/pageSize (default 30, max 100). Returns {leads, total, page, pageSize, totalPages}; `total` is the count for the filter, so use it (not the page length) when reporting how many leads there are. When the response carries notice 'PII_RELAY_ONLY' every lead on it is redacted. Number-scoped API key required." + LEAD_FIELDS_NOTE + UTC_NOTE,
  inputSchema: {
    formId: external_exports.string().min(1).optional().describe("restrict to one Instant Form id"),
    adId: external_exports.string().min(1).optional().describe("restrict to one ad id"),
    pageId: external_exports.string().min(1).optional().describe("restrict to one Facebook Page id"),
    ...dateRangeShape,
    page: external_exports.number().int().min(1).optional().describe("1-based page number"),
    pageSize: external_exports.number().int().min(1).max(100).optional().describe("items per page (default 30, max 100)")
  },
  handler: (client, args) => client.get("/v1/leads", {
    query: pickQuery(args, [
      "formId",
      "adId",
      "pageId",
      "startDate",
      "endDate",
      "page",
      "pageSize"
    ])
  })
});
var leadsGet = defineTool({
  name: "leads_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get one lead captured from a Meta Lead Ads Instant Form via GET /v1/leads/{id}, using the Pilot Status lead `id` returned by leads_list (not Meta's `leadgenId`). Returns {lead}; a lead of another number or one that was deleted answers 404 LEAD_NOT_FOUND. Number-scoped API key required." + LEAD_FIELDS_NOTE + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Pilot Status lead id (the `id` from leads_list)")
  },
  handler: (client, args) => client.get(`/v1/leads/${encodeURIComponent(String(args.id))}`)
});
var leadTools = [leadsList, leadsGet];

// ../mcp-tools/dist/tools/ads.js
var CONFIG_AUTH_NOTE = " Needs the `integrations:manage` permission (workspace ADMIN or OWNER) \u2014 ANALYST and AGENT are refused.";
var WRITE_NOTE = " This is a WRITE: it changes the workspace's configuration.";
var LEAD_SCOPE_NOTE = " Scope: a credential bound to one WhatsApp number (number-scoped key, or a tenant credential with a number selector) only sees and acts on that number's Page links; an account-wide credential sees the whole workspace.";
var ACCESS_NOTE = " There is no login/consent step: access comes from PARTNER SHARING \u2014 the advertiser adds the Pilot Status business portfolio (`partnerBusinessId`) as a partner in Meta Business Manager.";
function path(base, id) {
  return `${base}/${encodeURIComponent(String(id))}`;
}
var adAccountId = external_exports.string().regex(/^act_\d+$/, "adAccountId must look like act_<digits>").describe("Meta ad account id, e.g. act_1234567890");
var pageLinkId = external_exports.string().min(1).describe("Pilot Status Page link id (`pageLinkId` from lead_pages_list)");
var adsAccountsList = defineTool({
  name: "ads_accounts_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "List the Meta ad accounts connected to the workspace via GET /v1/ads/accounts, used to resolve ad, ad set and campaign NAMES for Click-to-WhatsApp and Lead Ads traffic. Returns {linked, candidates, partnerBusinessId, sharingLookup}. `linked[]` = {adAccountId, adAccountName, linkedAt, sharingActive}: sharingActive true = the partner grant is live, false = the advertiser revoked or never completed it, null = we could NOT check (Meta unavailable or not configured) \u2014 never report null as revoked. `candidates[]` = {adAccountId, adAccountName, accountStatus}: accounts already shared with Pilot Status that provably belong to this workspace's own ad traffic (a new workspace usually has none; it can still link its own act_ id with ads_accounts_link). `sharingLookup` is ok | unavailable | not_configured." + ACCESS_NOTE + " The advertiser must grant `ads_read` (view performance) on the ad account to that portfolio. Account-wide credential required (a number-scoped key is refused)." + CONFIG_AUTH_NOTE + UTC_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/ads/accounts")
});
var adsAccountsLink = defineTool({
  name: "ads_accounts_link",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Connect one Meta ad account to the workspace via POST /v1/ads/accounts, so its ads get names." + WRITE_NOTE + " The account must (1) be provably this workspace's \u2014 an ad from it reached this workspace's conversations, or it was linked before \u2014 else 409 AD_ACCOUNT_NOT_PROVEN; and (2) already be shared with the Pilot Status portfolio as a partner, else 409 AD_ACCOUNT_NOT_SHARED (tell the user to finish the partner grant in Meta Business Manager). 502 ADS_LOOKUP_UNAVAILABLE = Meta could not be asked, retry later; 503 ADS_NOT_CONFIGURED = the installation has no ads integration. Returns {link}. Account-wide credential required." + CONFIG_AUTH_NOTE,
  inputSchema: { adAccountId },
  handler: (client, args) => client.post("/v1/ads/accounts", { body: { adAccountId: args.adAccountId } })
});
var adsAccountsUnlink = defineTool({
  name: "ads_accounts_unlink",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Disconnect one Meta ad account from the workspace via DELETE /v1/ads/accounts/{adAccountId}." + WRITE_NOTE + " Soft disconnect: names already resolved stay, but NEW ads of that account stop getting names. 404 NOT_FOUND when it is not linked. Confirm with the user before calling unless they explicitly asked. Account-wide credential required." + CONFIG_AUTH_NOTE,
  inputSchema: { adAccountId },
  handler: (client, args) => client.delete(path("/v1/ads/accounts", args.adAccountId))
});
var adsSummary = defineTool({
  name: "ads_summary",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Click-to-WhatsApp volume per ad via GET /v1/ads/summary, ordered by conversation count descending, each ad with its resolved names and `leadCount` (Meta Lead Ads leads the same ad produced, same number bound and date range). Use this for 'which ads bring the most conversations/leads'. IMPORTANT when reporting: `conversations` counts DISTINCT conversations and `messages` counts messages \u2014 never present `messages` as the number of leads. The list is capped at 200 ads: when `truncated` is true the answer is PARTIAL \u2014 say so and suggest a narrower startDate/endDate. Scope: an account-wide credential reports the whole workspace (narrow with whatsappNumberId); a credential bound to one number reports that number only. Needs `analytics:read`, which every role holds (ANALYST included); it carries no conversation content, and `lastHeadline`/`lastSourceUrl` are null for ads seen only on RELAY_ONLY numbers. Each `ads[]` entry is {sourceId, sourceType, conversations, messages, firstAt, lastAt, lastSourceUrl, lastHeadline, adName, adsetId, adsetName, campaignId, campaignName, namesResolvedAt, leadCount}; the response also has total, limit and truncated." + AD_NAMES_NOTE + UTC_NOTE,
  inputSchema: {
    whatsappNumberId: external_exports.string().min(1).optional().describe("restrict to one WhatsApp number id (must be inside the credential's scope)"),
    ...dateRangeShape
  },
  handler: (client, args) => client.get("/v1/ads/summary", {
    query: pickQuery(args, ["whatsappNumberId", "startDate", "endDate"])
  })
});
var leadPagesList = defineTool({
  name: "lead_pages_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "List the Facebook Pages linked for Meta Lead Ads capture, and the Pages that can be linked, via GET /v1/lead-pages. Returns {linked, candidates, configured, partnerBusinessId, candidatesLookup, eligibilityBlocker}. `linked[]` = {pageLinkId, pageId, pageName, whatsappNumberId, subscribedAt, subscriptionError, linkedAt, leadsCount}: subscribedAt null means Meta is NOT pushing new leads for that Page (subscriptionError says why; lead_pages_resync retries). `candidates[]` = {pageId, pageName, missingTasks}: Pages shared with Pilot Status whose owner business owns the WABA of one of the workspace's official numbers; missingTasks [] = ready to link, a list = Page tasks Pilot Status still lacks, null = could not check. `eligibilityBlocker` NO_OFFICIAL_NUMBER = no official (Meta) number to prove ownership, so there are no candidates. `candidatesLookup` is ok | unavailable | not_configured." + ACCESS_NOTE + LEAD_SCOPE_NOTE + CONFIG_AUTH_NOTE + UTC_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/lead-pages")
});
var leadPagesLink = defineTool({
  name: "lead_pages_link",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Link one Facebook Page to a WhatsApp number for Meta Lead Ads capture via POST /v1/lead-pages." + WRITE_NOTE + " New leads of the Page's Instant Forms are stored and attributed to that number, and a backfill of the last 90 days starts in the background. `whatsappNumberId` may be omitted only when the credential is bound to exactly one number. Refusals: 409 PAGE_ALREADY_LINKED (with pageLinkId), 409 PAGE_NOT_ELIGIBLE (with reason: NO_OFFICIAL_NUMBER, PAGE_NOT_SHARED, PAGE_BUSINESS_MISMATCH \u2014 or none when another workspace holds it), 409 PAGE_MISSING_PERMISSION (with missingTasks), 404 NUMBER_NOT_FOUND, 403 NUMBER_NOT_IN_GRANT, 502 LEADS_LOOKUP_UNAVAILABLE, 503 LEADS_NOT_CONFIGURED. Returns {link} (same shape as lead_pages_list `linked[]`)." + LEAD_SCOPE_NOTE + CONFIG_AUTH_NOTE,
  inputSchema: {
    pageId: external_exports.string().regex(/^\d+$/, "pageId must be the numeric Facebook Page id").describe("numeric Facebook Page id (a `pageId` from lead_pages_list candidates)"),
    whatsappNumberId: external_exports.string().min(1).optional().describe("WhatsApp number that will receive the Page's leads")
  },
  handler: (client, args) => client.post("/v1/lead-pages", {
    body: {
      pageId: args.pageId,
      ...args.whatsappNumberId !== void 0 ? { whatsappNumberId: args.whatsappNumberId } : {}
    }
  })
});
var leadPagesUpdate = defineTool({
  name: "lead_pages_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Move a Page link to another WhatsApp number of the workspace via PATCH /v1/lead-pages/{pageLinkId}." + WRITE_NOTE + " Only NEW leads follow; leads already captured keep their number. Returns {link, autoSendDisabled}: autoSendDisabled true means the new number sends a different kind of message (official template vs free text) or sits on another WABA, so every automatic message of the link's forms was turned OFF \u2014 tell the user and point them to lead_forms_update. Both the current and the target number must be inside the credential's scope (403 NUMBER_NOT_IN_GRANT); 404 NOT_FOUND / NUMBER_NOT_FOUND." + CONFIG_AUTH_NOTE,
  inputSchema: {
    pageLinkId,
    whatsappNumberId: external_exports.string().min(1).describe("target WhatsApp number id")
  },
  handler: (client, args) => client.patch(path("/v1/lead-pages", args.pageLinkId), {
    body: { whatsappNumberId: args.whatsappNumberId }
  })
});
var leadPagesUnlink = defineTool({
  name: "lead_pages_unlink",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Unlink a Facebook Page from Meta Lead Ads capture via DELETE /v1/lead-pages/{pageLinkId}." + WRITE_NOTE + " DESTRUCTIVE and IRREVERSIBLE: it ERASES every lead captured through this link (their personal data is deleted) and deletes the link's form configurations, and Meta stops sending the Page's leads. Returns {unlinked, pageLinkId, deletedLeads}. ALWAYS confirm with the user, stating how many leads will be erased (`leadsCount` in lead_pages_list), before calling." + LEAD_SCOPE_NOTE + CONFIG_AUTH_NOTE,
  inputSchema: { pageLinkId },
  handler: (client, args) => client.delete(path("/v1/lead-pages", args.pageLinkId))
});
var leadPagesResync = defineTool({
  name: "lead_pages_resync",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Re-pull the last 90 days of leads of a linked Page via POST /v1/lead-pages/{pageLinkId}/resync, and retry the Meta subscription when the link is not subscribed." + WRITE_NOTE + " Answers 202 {started, pageLinkId, subscribedAt?, subscriptionError?} and runs in the background; already stored leads are not duplicated. One resync per link every 10 minutes: 429 RESYNC_COOLDOWN carries retryAfterSeconds \u2014 wait, do not loop. 409 PAGE_NOT_ELIGIBLE (with reason) means the Page no longer qualifies and the link was flagged; 503 RESYNC_UNAVAILABLE / 502 LEADS_LOOKUP_UNAVAILABLE = try later." + LEAD_SCOPE_NOTE + CONFIG_AUTH_NOTE,
  inputSchema: { pageLinkId },
  handler: (client, args) => client.post(`${path("/v1/lead-pages", args.pageLinkId)}/resync`)
});
var leadFormsList = defineTool({
  name: "lead_forms_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "List the Instant Forms of a linked Page with their lead configuration via GET /v1/lead-pages/{pageLinkId}/forms. Returns {forms, formsTruncated, numberIsOfficial, templates}. `forms[]` = {formId, formName, status, questions [{key, label, type, options}], consentCheckboxes [{key, text}], consentAvailable, config}: consentAvailable false means the checkbox list is UNKNOWN (could not be read), not empty; config is null when the form was never configured, else {formId, formName, consentDisclaimerKey, autoSendEnabled, templateId, freeText, variableMap, updatedAt}. `templates[]` = {id, name, variables}: the APPROVED templates the link's number can auto-send \u2014 only for an official (Meta) number (numberIsOfficial true); other numbers auto-send free text. Read this before lead_forms_update. 409 PAGE_MISSING_PERMISSION, 502 LEADS_LOOKUP_UNAVAILABLE, 503 LEADS_NOT_CONFIGURED." + LEAD_SCOPE_NOTE + CONFIG_AUTH_NOTE + UTC_NOTE,
  inputSchema: { pageLinkId },
  handler: (client, args) => client.get(`${path("/v1/lead-pages", args.pageLinkId)}/forms`)
});
var variableSource = external_exports.discriminatedUnion("source", [
  external_exports.object({ source: external_exports.literal("field"), key: external_exports.string().min(1) }),
  external_exports.object({ source: external_exports.literal("static"), value: external_exports.string().min(1) })
]);
var leadFormsUpdate = defineTool({
  name: "lead_forms_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Save (create or REPLACE) one form's lead configuration via PUT /v1/lead-pages/{pageLinkId}/forms/{formId}." + WRITE_NOTE + " With autoSendEnabled true the platform sends a WhatsApp message to every NEW lead of the form automatically, WITHOUT a human \u2014 confirm the message and the consent checkbox with the user before calling. Rules: auto-send requires consentDisclaimerKey (a `consentCheckboxes[].key` from lead_forms_list; 400 CONSENT_REQUIRED); an official number requires an APPROVED template (templateId from lead_forms_list `templates`) and freeText null (400 TEMPLATE_REQUIRED / TEMPLATE_NOT_ELIGIBLE / FREE_TEXT_NOT_ALLOWED); any other number requires freeText with {{placeholders}} and templateId null (400 FREE_TEXT_REQUIRED / TEMPLATE_NOT_ALLOWED); every template variable or placeholder must be mapped in variableMap (400 VARIABLES_UNMAPPED with missingVariables). variableMap maps a variable name to {source:'field', key:<question key>} or {source:'static', value:<text>}. Returns {config}." + LEAD_SCOPE_NOTE + CONFIG_AUTH_NOTE,
  inputSchema: {
    pageLinkId,
    formId: external_exports.string().regex(/^\d+$/, "formId must be the numeric Instant Form id").describe("numeric Instant Form id (from lead_forms_list)"),
    consentDisclaimerKey: external_exports.string().min(1).nullable().describe("key of the form's WhatsApp consent checkbox, or null"),
    autoSendEnabled: zBool.describe("true = message every new lead automatically"),
    templateId: external_exports.string().min(1).nullable().describe("APPROVED template id (official numbers only), or null"),
    freeText: external_exports.string().min(1).max(4096).nullable().describe("free-text message with {{placeholders}} (non-official numbers only), or null"),
    variableMap: external_exports.record(external_exports.string().min(1), variableSource).optional().describe("variable name \u2192 {source:'field', key} | {source:'static', value}"),
    formName: external_exports.string().max(255).nullable().optional().describe("display label of the form")
  },
  handler: (client, args) => {
    const body = {
      consentDisclaimerKey: args.consentDisclaimerKey,
      autoSendEnabled: args.autoSendEnabled,
      templateId: args.templateId,
      freeText: args.freeText
    };
    if (args.variableMap !== void 0)
      body.variableMap = args.variableMap;
    if (args.formName !== void 0)
      body.formName = args.formName;
    return client.put(`${path("/v1/lead-pages", args.pageLinkId)}/forms/${encodeURIComponent(String(args.formId))}`, { body });
  }
});
var adsTools = [
  adsAccountsList,
  adsAccountsLink,
  adsAccountsUnlink,
  adsSummary,
  leadPagesList,
  leadPagesLink,
  leadPagesUpdate,
  leadPagesUnlink,
  leadPagesResync,
  leadFormsList,
  leadFormsUpdate
];

// ../mcp-tools/dist/tools/groups.js
var groupIdParam = external_exports.string().min(1).describe("WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks.");
var participantsParam = external_exports.array(external_exports.string().min(1)).min(1).describe("WhatsApp participants as phone numbers in E.164 digits");
function groupPath(groupId, suffix = "") {
  return `/v1/groups/${encodeURIComponent(String(groupId))}${suffix}`;
}
var groupsList = defineTool({
  name: "groups_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "List WhatsApp groups for the key's connected instance via GET /v1/groups. Works for both unofficial (QR) numbers and official Meta Cloud API numbers (an approved Official Business Account). Number-scoped API key required.",
  inputSchema: {},
  handler: (client) => client.get("/v1/groups")
});
var groupsCreate = defineTool({
  name: "groups_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Create a WhatsApp group via POST /v1/groups. Provide a subject and optional initial participants (E.164 digits). Works for unofficial numbers and Meta Cloud API numbers (approved Official Business Account); Meta numbers that are not OBA / do not have groups enabled return 400 META_GROUPS_NOT_ELIGIBLE. Number-scoped API key required.",
  inputSchema: {
    subject: external_exports.string().min(1).describe("Group subject / name"),
    participants: participantsParam.optional()
  },
  handler: (client, args) => client.post("/v1/groups", { body: args })
});
var groupInfo = defineTool({
  name: "group_info",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Fetch a WhatsApp group's info (subject, participants and their roles) via GET /v1/groups/{groupId}. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.",
  inputSchema: {
    groupId: groupIdParam
  },
  handler: (client, args) => client.get(groupPath(args.groupId))
});
var groupParticipantsAdd = defineTool({
  name: "group_participants_add",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Add participants to a WhatsApp group via POST /v1/groups/{groupId}/participants. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.",
  inputSchema: {
    groupId: groupIdParam,
    participants: participantsParam
  },
  handler: (client, args) => client.post(groupPath(args.groupId, "/participants"), {
    body: { participants: args.participants }
  })
});
var groupParticipantsRemove = defineTool({
  name: "group_participants_remove",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Remove participants from a WhatsApp group via DELETE /v1/groups/{groupId}/participants. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.",
  inputSchema: {
    groupId: groupIdParam,
    participants: participantsParam
  },
  handler: (client, args) => client.delete(groupPath(args.groupId, "/participants"), {
    body: { participants: args.participants }
  })
});
var groupParticipantsPromote = defineTool({
  name: "group_participants_promote",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Promote participants to admin in a WhatsApp group via POST /v1/groups/{groupId}/participants/promote. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.",
  inputSchema: {
    groupId: groupIdParam,
    participants: participantsParam
  },
  handler: (client, args) => client.post(groupPath(args.groupId, "/participants/promote"), {
    body: { participants: args.participants }
  })
});
var groupParticipantsDemote = defineTool({
  name: "group_participants_demote",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Demote admins to regular participants in a WhatsApp group via POST /v1/groups/{groupId}/participants/demote. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.",
  inputSchema: {
    groupId: groupIdParam,
    participants: participantsParam
  },
  handler: (client, args) => client.post(groupPath(args.groupId, "/participants/demote"), {
    body: { participants: args.participants }
  })
});
var groupInvite = defineTool({
  name: "group_invite",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Get (or reset) a WhatsApp group's invite link via POST /v1/groups/{groupId}/invite. Pass reset:true to revoke the current link and generate a new one. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.",
  inputSchema: {
    groupId: groupIdParam,
    reset: external_exports.boolean().optional().describe("Revoke the current invite link and generate a fresh one")
  },
  handler: (client, args) => client.post(groupPath(args.groupId, "/invite"), {
    body: args.reset ? { reset: true } : {}
  })
});
var groupPin = defineTool({
  name: "group_pin",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Pin or unpin a message in a WhatsApp group via POST /v1/groups/{groupId}/pin. Provide the messageId and action ('pin' or 'unpin'). Supported on Meta Cloud API and Evolution GO; Evolution v2 does not support pinning group messages. Number-scoped API key required.",
  inputSchema: {
    groupId: groupIdParam,
    messageId: external_exports.string().min(1).describe("Provider message id to pin/unpin"),
    action: external_exports.enum(["pin", "unpin"]).describe("Whether to pin or unpin the message")
  },
  handler: (client, args) => client.post(groupPath(args.groupId, "/pin"), {
    body: { messageId: args.messageId, action: args.action }
  })
});
var newslettersList = defineTool({
  name: "newsletters_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "List WhatsApp newsletter channels for the key's connected instance via GET /v1/newsletters. Number-scoped API key required. Not supported for Meta numbers.",
  inputSchema: {},
  handler: (client) => client.get("/v1/newsletters")
});
var groupTools = [
  groupsList,
  groupsCreate,
  groupInfo,
  groupParticipantsAdd,
  groupParticipantsRemove,
  groupParticipantsPromote,
  groupParticipantsDemote,
  groupInvite,
  groupPin,
  newslettersList
];

// ../mcp-tools/dist/tools/numbers.js
var numbersList = defineTool({
  name: "numbers_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List all WhatsApp numbers for the tenant via GET /v1/numbers, including per-connection state and aggregate connection status. Works with tenant- or number-scoped keys. Soft-deleted numbers are HIDDEN here even while they are still restorable, so a number missing from this list is not necessarily gone: within 30 days of a numbers_delete it can still be recovered with numbers_restore using the id the delete was called with. Meta (Cloud API) items carry a `coexistence` block \u2014 see numbers_get for how to read it.",
  inputSchema: {},
  handler: (client) => client.get("/v1/numbers")
});
var numbersGet = defineTool({
  name: "numbers_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get the full detail of ONE WhatsApp number via GET /v1/numbers/{id}: flat connection `state` / `isFullyConnected`, a `health` block (qualityRating, messagingLimitTier, metaStatus, sendable), and \u2014 for official Meta Cloud API numbers \u2014 a nested `meta` block with phone, profile, and WABA info from the Meta Graph. `meta` is null for unofficial (QR-paired) numbers. Secrets are never returned. Set `refresh: true` to force a live Meta Graph fetch (cached otherwise). Returns 404 if the id is not in the caller's tenant. To answer whether the number is in COEXISTENCE (still on the WhatsApp Business app while also connected to the Cloud API), read the `coexistence` block \u2014 NEVER `meta.phone.platformType`, which says CLOUD_API for a coexistence number because it IS on the Cloud API. `coexistence.status` is CONFIRMED / NO / LIKELY / UNKNOWN, and UNKNOWN does not mean no.",
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number / instance id"),
    refresh: zBool.optional().describe("Force a live Meta Graph fetch instead of the cached snapshot (Meta numbers only)")
  },
  handler: (client, args) => client.get(`/v1/numbers/${encodeURIComponent(String(args.id))}`, {
    query: args.refresh ? { refresh: "1" } : void 0
  })
});
var numbersCreate = defineTool({
  name: "numbers_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Create a new WhatsApp number (unofficial QR pairing) via POST /v1/numbers and return the QR code / pairing code to connect it. The 201 answer carries a top-level `numberId`: the id of the new WhatsApp number \u2014 the same `id` numbers_list returns, the one numbers_get / numbers_delete take, and the `data.numberId` of the number.* webhooks. Keep it; `instance` (and `instance.id`) is the provider connection, not the number id. The phone must be unique for the tenant. If that phone was deleted recently it is still held in its 30-day recovery window, and this fails with 409 `NUMBER_SOFT_DELETED` carrying `numberId` and `restorableUntil`: recover that row with numbers_restore instead of creating a second one \u2014 creating is not the way to undo a delete.",
  inputSchema: {
    name: external_exports.string().min(1).max(60).describe("Display name for the number"),
    number: external_exports.string().min(10).regex(/^\+?\d+$/, "number must be a valid phone number").describe("Phone in E.164 digits"),
    linkToApiKey: zBool.optional().describe("Link the new number to the calling number-scoped key (default true for number keys)"),
    historyImportEnabled: zBool.optional().describe("Import the device history the provider dumps on connect (default TRUE). Decide it HERE: the dump is a one-off burst right after the connection and cannot be requested later, so turning it off with numbers_settings_update after creating races it."),
    webhookHistoricalMessages: zBool.optional().describe("Deliver historical messages to the tenant's webhooks (default false)"),
    ignoreNewsletters: zBool.optional().describe("Drop WhatsApp Channel (@newsletter) posts on ingestion: no conversation, no stored message, no webhook (default false)"),
    markReadOnSend: zBool.optional().describe("Meta Cloud API numbers only: default for messages_send `markRead` \u2014 whether a send shows 'typing' and marks the contact's last inbound message read (default true). Stored but without effect on unofficial numbers (use readMessages there).")
  },
  handler: (client, args) => {
    const { historyImportEnabled, webhookHistoricalMessages, ignoreNewsletters, markReadOnSend, ...rest } = args;
    const settings = {};
    if (historyImportEnabled !== void 0)
      settings.historyImportEnabled = historyImportEnabled;
    if (webhookHistoricalMessages !== void 0) {
      settings.webhookHistoricalMessages = webhookHistoricalMessages;
    }
    if (ignoreNewsletters !== void 0)
      settings.ignoreNewsletters = ignoreNewsletters;
    if (markReadOnSend !== void 0)
      settings.markReadOnSend = markReadOnSend;
    return client.post("/v1/numbers", {
      body: { ...rest, ...Object.keys(settings).length ? { settings } : {} }
    });
  }
});
var numbersDelete = defineTool({
  name: "numbers_delete",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Delete a WhatsApp number / instance via DELETE /v1/numbers/{id}. This is a REVERSIBLE 30-day soft delete, not a wipe: the row is kept and the response returns `{ ok, restorableUntil }` \u2014 an ISO-8601 deadline until which numbers_restore brings the number back. After that deadline a background job purges it for good. What is NOT reversible is the CONNECTION: the paired device is logged out immediately, so a restored number comes back DISCONNECTED and has to be re-paired with numbers_connect (or re-provisioned at Meta). Message history, templates, webhooks and API keys survive the window and are only destroyed at purge time. Does NOT reduce your paid number capacity \u2014 the freed slot stays available to reconnect another number within the current billing cycle; to lower paid capacity, schedule a reduction with subscription_extra_numbers_remove (applies next cycle). IMPORTANT for delete-and-recreate flows: while the number sits in the window, re-creating the SAME phone with numbers_create fails with 409 `NUMBER_SOFT_DELETED` (the body carries `numberId` and `restorableUntil`). Recover it with numbers_restore, or destroy it immediately \u2014 and irreversibly \u2014 with numbers_purge (DELETE /v1/numbers/{id}/purge).",
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number / instance id")
  },
  handler: (client, args) => client.delete(`/v1/numbers/${encodeURIComponent(String(args.id))}`)
});
var numbersRestore = defineTool({
  name: "numbers_restore",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Undo a numbers_delete via POST /v1/numbers/{id}/restore, while the number is still inside its 30-day recovery window (the `restorableUntil` the delete returned). Returns `{ ok, requiresReconnect: true }`. \u26A0\uFE0F It restores the number's RECORD, not its connection: the device was logged out when the number was deleted, so after restoring you must re-pair it \u2014 numbers_connect for an unofficial (QR) number, or re-provisioning at Meta for a Cloud API one. Do not tell the user the number is working again until it reconnects. Errors: 404 when the id is unknown, was never deleted, or the 30 days have already elapsed (past the window it is indistinguishable from not existing, and there is NO way back \u2014 a purged number must be created again from scratch); 409 `NUMBER_ALREADY_ACTIVE` when the same phone has meanwhile been reconnected somewhere else, in which case restoring is impossible and the existing active number is the one to use.",
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number id that was soft-deleted")
  },
  handler: (client, args) => client.post(`/v1/numbers/${encodeURIComponent(String(args.id))}/restore`)
});
var numbersPurge = defineTool({
  name: "numbers_purge",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "PERMANENTLY destroy a WhatsApp number via DELETE /v1/numbers/{id}/purge \u2014 IRREVERSIBLE, there is no restore afterwards. Unlike numbers_delete (a 30-day soft delete), this erases the number and everything hanging from it right away: message history, chats, templates, webhooks scoped to it and its API keys, and it deregisters a Meta number at Meta. Accepts a number that is already in the recovery window (the usual case: numbers_delete, then numbers_purge) or an active one. Use it when the SAME phone must be created again right now \u2014 numbers_create answers 409 `NUMBER_SOFT_DELETED` while the deleted row is still inside the window. Billing is the same as after numbers_delete, so never purge to save money: on Pay As You Go a deleted number is already out of the next cycle's charge, and on the other plans paid capacity only drops through subscription_extra_numbers_remove. Returns `{ ok: true }`. Errors: 403 `PERMISSION_DENIED` unless the consenting user is the workspace OWNER; 404 when the id is unknown or was already purged. Always confirm with the user before calling it.",
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number id (active or already soft-deleted)")
  },
  handler: (client, args) => client.delete(`/v1/numbers/${encodeURIComponent(String(args.id))}/purge`)
});
var numbersStatus = defineTool({
  name: "numbers_status",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Get the live connection state of a WhatsApp number via GET /v1/numbers/{id}/status (e.g. OPEN, CONNECTING, CLOSE). A Meta number still inside the Embedded Signup dialog answers PENDING, and EXPIRED once that window closed without completion.",
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number / instance id")
  },
  handler: (client, args) => client.get(`/v1/numbers/${encodeURIComponent(String(args.id))}/status`)
});
var numbersConnect = defineTool({
  name: "numbers_connect",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Get the QR code + pairing code to connect an unofficial (QR-paired) WhatsApp number via GET /v1/numbers/{id}/connect. Returns { qrcodeBase64, pairingCode } \u2014 scan the QR in WhatsApp, or type the pairing code under 'Link with phone number'. Returns 409 if the number is already connected (state OPEN). Not applicable to Meta Cloud API numbers.",
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number / instance id")
  },
  handler: (client, args) => client.get(`/v1/numbers/${encodeURIComponent(String(args.id))}/connect`)
});
var numbersRemotePairing = defineTool({
  name: "numbers_remote_pairing",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: 'Start REMOTE onboarding of a WhatsApp number and return a link the user opens in their browser to finish connecting (POST /v1/numbers/remote-pairing). Before calling, ASK the user which connection type they want:\n  \u2022 Official Meta \u2014 Embedded Signup: `provider:"META"`, `metaFlow:"embedded"` (Facebook dialog; the user picks the number there, so name/number are optional).\n  \u2022 Official Meta \u2014 Cloud API credentials: `provider:"META"`, `metaFlow:"credentials"` (hosted form to paste WABA/phone-id/token).\n  \u2022 Unofficial (Pilot Status QR): `provider:"PILOT_STATUS"` \u2014 `name` AND `number` are REQUIRED; the link shows a QR / pairing code.\nReturns the link to hand to the user: `remotePairingUrl` (+ `expiresAt`) for Meta, or the hosted connect URL for Pilot Status. Requires a tenant- or number-scoped key; NOT available for per-number OAuth connections (403).',
  inputSchema: {
    provider: external_exports.enum(["PILOT_STATUS", "META"]).optional().describe("PILOT_STATUS = unofficial QR; META = official Cloud API (default PILOT_STATUS)"),
    metaFlow: external_exports.enum(["embedded", "credentials"]).optional().describe("For META: 'embedded' = Facebook Embedded Signup, 'credentials' = manual Cloud API form"),
    name: external_exports.string().min(1).max(60).optional().describe("Display name (required for PILOT_STATUS; optional label for META)"),
    number: external_exports.string().min(10).regex(/^\+?\d+$/, "number must be a valid phone number").optional().describe("Phone in E.164 digits (required for PILOT_STATUS)"),
    redirectUrl: external_exports.string().url().optional().describe("Where to send the user after connecting"),
    externalRef: external_exports.string().max(200).optional().describe("Your own reference id, echoed back")
  },
  handler: (client, args) => client.post("/v1/numbers/remote-pairing", { body: args })
});
var numbersCheck = defineTool({
  name: "numbers_check",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Check whether one or more phone numbers exist on WhatsApp via POST /v1/numbers/check. ONLY for non-official (Evolution GO/v2) numbers \u2014 Meta Cloud API numbers return 400 NOT_SUPPORTED_FOR_META. For Brazilian (+55) mobile numbers it double-checks the 9th-digit variant to avoid false negatives. Returns results[] with { input, exists, number (the registered WhatsApp digits to send to, or null), name }.",
  inputSchema: {
    numbers: external_exports.array(external_exports.string().min(1)).min(1).max(20).optional().describe("Phone numbers to check (1\u201320, E.164 digits). Provide this OR `number`."),
    number: external_exports.string().min(1).optional().describe("A single phone number to check (E.164 digits). Alternative to `numbers`.")
  },
  handler: (client, args) => client.post("/v1/numbers/check", { body: args })
});
var goFlag = (what) => zBool.nullable().optional().describe(`${what}. null = volta ao default do provider.`);
var numbersSettingsUpdate = defineTool({
  name: "numbers_settings_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Update per-number settings via PATCH /v1/numbers/{id}. This is the ONLY settings endpoint \u2014 there is no POST /v1/numbers/{id}/settings, and Evolution's `syncFullHistory` does not exist here. Partial: only the fields you send change.\nHISTORY (all providers): on connect, WhatsApp dumps the device's history and the platform imports up to 30 days back. `historyImportEnabled` decides whether it is stored, and it defaults to TRUE \u2014 decide it on numbers_create, because the dump is a one-off burst right after the connection and changing the flag afterwards arrives too late. `webhookHistoricalMessages` decides whether those old messages are DELIVERED to the tenant's webhook \u2014 false by default, because every reconnect replays the history and the integration cannot tell it apart from new traffic (on the FREE plan it also consumes inbound quota). To READ history use messages_history instead.\nCHANNELS (all providers): `ignoreNewsletters: true` drops WhatsApp Channel (@newsletter) posts on ingestion \u2014 no conversation, no stored message, no webhook. It is NOT an Evolution GO field: the provider has no @newsletter gate to push it to (unlike ignoreGroups, which it applies itself), so a channel post always arrives and can only be refused on our side. A Meta number never receives channels, so there it is stored with nothing to drop.\nREAD ON SEND (Meta only): `markReadOnSend` (default true) is the default for messages_send `markRead` \u2014 false sends without 'typing' and leaves the contact's last inbound message unread. No effect on unofficial numbers (their read-on-arrival is `readMessages`).\nADVANCED (Evolution GO / unofficial numbers only): alwaysOnline, rejectCall, msgRejectCall, readMessages, ignoreGroups, ignoreStatus. Field names are the GO dialect \u2014 NOT the v2 `groupsIgnore`/`readStatus`/`msgCall`. Passing null resets a field to the provider default. On a Meta number these are stored but never applied; the response's `settings.appliesTo.advanced` says `none` in that case.\nValues are persisted on the number AND pushed to its connected instances; `settingsSync` reports { applied, failed, skipped }. The push is best-effort \u2014 a disconnected instance picks the value up on its next provisioning.",
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number id"),
    historyImportEnabled: zBool.optional().describe("Import the provider's on-connect history dump into the chat (default TRUE). On an already-connected number this only affects the NEXT connection: the history of the one that already happened cannot be fetched again."),
    webhookHistoricalMessages: zBool.optional().describe("Deliver historical messages to the tenant's webhooks (default false)"),
    ignoreNewsletters: zBool.optional().describe("Drop WhatsApp Channel (@newsletter) posts on ingestion: no conversation, no stored message, no webhook (default false)"),
    markReadOnSend: zBool.optional().describe("Meta Cloud API numbers only: default for messages_send `markRead` \u2014 whether a send shows 'typing' and marks the contact's last inbound message read (default true). Stored but without effect on unofficial numbers (use readMessages there)."),
    alwaysOnline: goFlag("Keep the WhatsApp presence permanently online"),
    rejectCall: goFlag("Auto-reject incoming calls"),
    msgRejectCall: external_exports.string().max(1e3).nullable().optional().describe("Text replied when a call is rejected (empty = no reply). null = provider default."),
    readMessages: goFlag("Mark every received message as read"),
    ignoreGroups: goFlag("Drop group messages inside the provider (GO dialect: ignoreGroups)"),
    ignoreStatus: goFlag("Drop status/stories updates")
  },
  handler: (client, args) => {
    const { id, ...rest } = args;
    const settings = {};
    for (const [key, value] of Object.entries(rest)) {
      if (value !== void 0)
        settings[key] = value;
    }
    return client.patch(`/v1/numbers/${encodeURIComponent(String(id))}`, {
      body: { settings }
    });
  }
});
var numbersPay = defineTool({
  name: "numbers_pay",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: 'Pay the pending extra-number charge of ONE number via POST /v1/numbers/{id}/pay and resume sending from it. \u26A0\uFE0F This CHARGES MONEY right away (wallet credits first, then the saved card): confirm with the user before calling it. Use it when a number has `extraChargeUnpaidSince` set (numbers_list / numbers_get) or a send was refused with `409 NUMBER_BLOCKED` and `reason: "extra_charge_unpaid"`: the extra number is charged when a number first connects, and a refused charge blocks sending from that number until it is paid. Returns `{ ok, status }`: `paid` (one extra was bought, the block is lifted) or `not_required` (nothing is owed for this number; safe to call again). Errors: 402 `PAYMENT_FAILED` (the saved card was refused: the user must fix or replace the card) or `INSUFFICIENT_FUNDS` (no balance and no usable card: top up the wallet or save a card, either one retries the charge by itself); 502 `PAYMENT_PROVIDER_ERROR` (the charge could not be confirmed; it is retried automatically, do NOT call again in a loop); 409 `PAYMENT_IN_PROGRESS` (another payment for this workspace is running, retry in a few seconds); 404 `NUMBER_NOT_FOUND`; 403 when the key is number-scoped or lacks `billing:manage` (with an OAuth token only the workspace OWNER has it). A number connected by QR code that stays unpaid for 7 days is disconnected (`extraChargeDisconnectAt`); a Meta Cloud API number is not, it stays blocked.',
  inputSchema: {
    id: external_exports.string().min(1).describe("WhatsApp number id whose extra-number charge is unpaid")
  },
  handler: (client, args) => client.post(`/v1/numbers/${encodeURIComponent(String(args.id))}/pay`)
});
var numberTools = [
  numbersList,
  numbersGet,
  numbersCreate,
  numbersDelete,
  numbersRestore,
  numbersPurge,
  numbersPay,
  numbersStatus,
  numbersConnect,
  numbersRemotePairing,
  numbersCheck,
  numbersSettingsUpdate
];

// ../mcp-tools/dist/lib/confirm-token.js
import { createHash as createHash2, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
var CONFIRM_TOKEN_ARG = "confirm_token";
var CONFIRM_TOKEN_TTL_SECONDS = 300;
var TOKEN_PREFIX = "pct1";
var InMemoryConfirmTokenStore = class {
  now;
  used = /* @__PURE__ */ new Map();
  constructor(now = Date.now) {
    this.now = now;
  }
  markUsed(jti, ttlSeconds) {
    const t = this.now();
    for (const [k, exp] of this.used)
      if (exp <= t)
        this.used.delete(k);
    if (this.used.has(jti))
      return false;
    this.used.set(jti, t + ttlSeconds * 1e3);
    return true;
  }
};
var store = new InMemoryConfirmTokenStore();
function canonical(value) {
  if (Array.isArray(value))
    return value.map(canonical);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      const v = value[key];
      if (v === void 0)
        continue;
      out[key] = canonical(v);
    }
    return out;
  }
  return value;
}
function hashConfirmArgs(args) {
  const { [CONFIRM_TOKEN_ARG]: _ignored, ...rest } = args;
  return createHash2("sha256").update(JSON.stringify(canonical(rest))).digest("base64url");
}
function macKey(principal) {
  const secret = process.env.PS_CONFIRM_TOKEN_SECRET ?? "";
  return createHash2("sha256").update(`ps-confirm-token-v1\0${secret}\0${principal}`).digest();
}
function sign(payload, principal) {
  return createHmac("sha256", macKey(principal)).update(payload).digest("base64url");
}
function issueConfirmToken(binding, opts = {}) {
  const now = opts.now ?? Date.now();
  const exp = now + (opts.ttlSeconds ?? CONFIRM_TOKEN_TTL_SECONDS) * 1e3;
  const payload = {
    t: binding.tool,
    a: hashConfirmArgs(binding.args),
    s: binding.scope ?? "",
    e: exp,
    j: randomBytes(12).toString("base64url")
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return {
    token: `${TOKEN_PREFIX}.${encoded}.${sign(encoded, binding.principal)}`,
    expiresAt: new Date(exp).toISOString()
  };
}
async function consumeConfirmToken(token, binding, opts = {}) {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX)
    return { ok: false, reason: "INVALID" };
  const [, encoded, mac] = parts;
  const expected = Buffer.from(sign(encoded, binding.principal));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: "INVALID" };
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "INVALID" };
  }
  if (payload.t !== binding.tool || payload.a !== hashConfirmArgs(binding.args) || payload.s !== (binding.scope ?? "")) {
    return { ok: false, reason: "MISMATCH" };
  }
  const now = opts.now ?? Date.now();
  if (typeof payload.e !== "number" || payload.e <= now)
    return { ok: false, reason: "EXPIRED" };
  const ttlSeconds = Math.max(1, Math.ceil((payload.e - now) / 1e3));
  const first = await (opts.store ?? store).markUsed(`${payload.t}:${payload.j}`, ttlSeconds);
  if (!first)
    return { ok: false, reason: "USED" };
  return { ok: true };
}
var FAILURE_MESSAGES = {
  INVALID: "The confirm_token is not valid for this caller. Call the tool again WITHOUT confirm_token to get a fresh preview and token.",
  EXPIRED: `The confirm_token expired (it lives ${CONFIRM_TOKEN_TTL_SECONDS / 60} minutes). Call the tool again WITHOUT confirm_token, show the new preview to the user and ask again.`,
  MISMATCH: "The confirm_token was issued for different arguments (or another tool). Repeat EXACTLY the arguments of the preview call, or request a new preview.",
  USED: "This confirm_token was already used: the action has already run. Do not repeat it; check the current state instead."
};
function confirmTokenError(reason) {
  return new ApiError({
    message: FAILURE_MESSAGES[reason],
    status: 400,
    code: `CONFIRM_TOKEN_${reason}`
  });
}
var PROTOCOL_NOTE = " CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` \u2014 nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.";
function defineConfirmedTool(spec) {
  const inputSchema = {
    ...spec.inputSchema,
    [CONFIRM_TOKEN_ARG]: external_exports.string().min(1).optional().describe("Omit on the first call (returns a preview + token). On the second call, pass the confirm_token from the preview \u2014 only after the user explicitly confirmed.")
  };
  return {
    name: spec.name,
    description: spec.description + PROTOCOL_NOTE,
    annotations: spec.annotations,
    inputSchema,
    requiresConfirmToken: true,
    handler: async (client, args) => {
      const binding = {
        tool: spec.name,
        args,
        principal: client.confirmationPrincipal(),
        scope: spec.scope?.(args)
      };
      const token = args[CONFIRM_TOKEN_ARG];
      if (typeof token !== "string" || token.length === 0) {
        const preview = await spec.preview(client, args);
        const issued = issueConfirmToken(binding);
        const answer = {
          status: "CONFIRMATION_REQUIRED",
          preview,
          confirm_token: issued.token,
          expires_at: issued.expiresAt,
          next_step: `Nothing was changed. Show this preview to the user. If they explicitly confirm, call ${spec.name} again with the same arguments plus confirm_token.`
        };
        return answer;
      }
      const check = await consumeConfirmToken(token, binding);
      if (!check.ok)
        throw confirmTokenError(check.reason);
      const { [CONFIRM_TOKEN_ARG]: _token, ...executeArgs } = args;
      return spec.execute(client, executeArgs);
    }
  };
}

// ../mcp-tools/dist/tools/templates.js
var examplesField = external_exports.record(external_exports.string()).describe('Required. Example values keyed by variable name \u2014 one non-empty example per `{{var}}` used anywhere in the body/header/buttons (e.g. { "name": "Alice", "1": "https://ex.co/x" }). Pass {} only when the body has no variables. The API rejects (TEMPLATE_EXAMPLES_REQUIRED) if any variable is missing an example.');
var BODY_MATRIX = "Template body \u2014 plain text with {{name}} variables, or the full template JSON supporting: header (TEXT, or media IMAGE/VIDEO/DOCUMENT \u2014 media is accepted ONLY as a URL via header.url; base64 is NOT supported through MCP, it is exclusive to the REST API), body text with {{name}} variables, footer, and buttons of type QUICK_REPLY, URL (static or dynamic with a {{1}} suffix), PHONE_NUMBER and COPY_CODE (up to 10 buttons total; at most 2 URL and 1 PHONE_NUMBER). An `examples` object is required, with one example per variable.";
var templatesList = defineTool({
  name: "templates_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List message templates for the key's WhatsApp number via GET /v1/templates. Each item includes `source` (META | PILOT_STATUS), `metaStatus` (APPROVED | PENDING | REJECTED | DISABLED | \u2026, null for non-Meta), `metaLanguage` and `sendable`. IMPORTANT: only `sendable: true` templates can actually be used with messages_send \u2014 on a Meta Cloud API number that means a META template APPROVED by Meta; PENDING/REJECTED Meta templates and non-Meta (PILOT_STATUS) templates are NOT sendable on a Meta number. Do not present a template as usable unless it is sendable. Number-scoped API key required.",
  inputSchema: {},
  handler: (client) => client.get("/v1/templates")
});
var templatesCreate = defineTool({
  name: "templates_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Create a message template via POST /v1/templates. The template is scoped to the key's WhatsApp number (and submitted to Meta for Meta numbers). You MUST pass an `examples` value for every {{variable}} in the body (media headers are URL-only via header.url). Number-scoped API key required.",
  inputSchema: {
    name: external_exports.string().min(1).max(100).describe("Template name (letters/numbers; separators become _)"),
    category: external_exports.enum(["OTP", "UTILITY", "MARKETING"]).optional().describe("Template category (default UTILITY)"),
    body: external_exports.string().min(1).describe(BODY_MATRIX),
    examples: examplesField,
    variables: external_exports.array(external_exports.string()).optional().describe("Variable names (auto-derived from body if omitted)"),
    language: external_exports.string().optional().describe("Meta language code, e.g. pt_BR (default pt_BR)")
  },
  handler: (client, args) => client.post("/v1/templates", { body: args })
});
var templatesGet = defineTool({
  name: "templates_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Fetch a single template by id via GET /v1/templates/{id}. Returns `source`, `metaStatus`, `metaLanguage` and `sendable` \u2014 only `sendable: true` templates can be used with messages_send (on a Meta number, a META template APPROVED by Meta). Number-scoped API key required.",
  inputSchema: {
    id: external_exports.string().min(1).describe("Template id")
  },
  handler: (client, args) => client.get(`/v1/templates/${encodeURIComponent(String(args.id))}`)
});
var templatesInsights = defineTool({
  name: "templates_insights",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Meta's analytics for one template via GET /v1/templates/{id}/insights: sent/delivered/read `totals`, `readRate` (null when nothing was delivered), button `clicks` ({ type, buttonContent, count }) and a `daily` series ({ date: YYYY-MM-DD, sent, delivered, read }) over the last 7, 30 or 90 days (default 30), plus the template's name, status, category, language and qualityScore. Only META templates have insights: a non-Meta template fails with 409 TEMPLATE_NOT_ON_META, and WhatsApp Business App / coexistence accounts fail with 422 TEMPLATE_INSIGHTS_UNAVAILABLE_SMB (Meta provides no insights there \u2014 tell the user, do not retry). The first call may enable template insights on the WABA at Meta. Number-scoped API key required.",
  inputSchema: {
    id: external_exports.string().min(1).describe("Template id"),
    days: external_exports.union([external_exports.literal(7), external_exports.literal(30), external_exports.literal(90)]).optional().describe("Window in days: 7, 30 (default) or 90")
  },
  handler: (client, args) => client.get(`/v1/templates/${encodeURIComponent(String(args.id))}/insights`, {
    query: pickQuery(args, ["days"])
  })
});
var templatesUpdate = defineTool({
  name: "templates_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Update a template's body via PUT /v1/templates/{id} (re-submits to Meta for Meta numbers). You MUST pass an `examples` value for every {{variable}} in the new body (media headers are URL-only via header.url). Number-scoped API key required.",
  inputSchema: {
    id: external_exports.string().min(1).describe("Template id"),
    body: external_exports.string().min(1).describe(BODY_MATRIX),
    examples: examplesField
  },
  handler: (client, args) => client.put(`/v1/templates/${encodeURIComponent(String(args.id))}`, {
    body: { body: args.body, examples: args.examples }
  })
});
var templatesSubmit = defineTool({
  name: "templates_submit",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: `Submit a template to Meta for approval via POST /v1/templates/{id}/submit \u2014 the dashboard's "Submit to Meta". Use it for a PILOT_STATUS template (never sent to Meta) or to re-submit a REJECTED one. The target is the key's (or selected) WhatsApp number, which must be a Meta Cloud API number with a WABA (otherwise 422 TEMPLATE_REQUIRES_META_NUMBER). Returns the template (source META, usually metaStatus PENDING) plus metaTemplateId; Meta reviews asynchronously, so check later with templates_get or templates_sync. Typed refusals: 400 with a code naming the problem (e.g. TEMPLATE_URL_BLOCKED, TEMPLATE_BUTTON_INVALID, META_API_ERROR \u2014 fix the template, do not retry unchanged), 409 TEMPLATE_NOT_EDITABLE (Meta no longer accepts edits in its current status). Number-scoped API key required.`,
  inputSchema: {
    id: external_exports.string().min(1).describe("Template id")
  },
  handler: (client, args) => client.post(`/v1/templates/${encodeURIComponent(String(args.id))}/submit`, { body: {} })
});
var templatesSync = defineTool({
  name: "templates_sync",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: `Sync the template catalogue from Meta via POST /v1/templates/sync \u2014 the dashboard's "Sync from Meta". Pulls every template of the number's WABA, creating missing ones and updating status, category and content of existing ones (e.g. a PENDING template that Meta has since APPROVED). Returns { created, updated }. The number must be a Meta Cloud API number with a WABA (otherwise 422 TEMPLATE_REQUIRES_META_NUMBER). 429 TEMPLATE_SYNC_IN_PROGRESS while another sync of the same number runs \u2014 wait (up to 120 s) instead of retrying in a loop. Number-scoped API key required.`,
  inputSchema: {},
  handler: (client) => client.post("/v1/templates/sync", { body: {} })
});
var templateDeletePath = (args) => `/v1/templates/${encodeURIComponent(String(args.id))}`;
var templatesDelete = defineConfirmedTool({
  name: "templates_delete",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Delete a template by id via DELETE /v1/templates/{id}. For a Meta template this deletes it ON META too \u2014 by NAME, so every language version of that name on the WABA \u2014 and it is IRREVERSIBLE (Meta blocks reusing the name for about 30 days). The preview (DELETE /v1/templates/{id}?dry_run=true) says what will be deleted, on which WABA and through which number. If Meta refuses the deletion the execution fails with HTTP 409 META_TEMPLATE_DELETE_REFUSED and NOTHING is deleted \u2014 report it, do not retry blindly. Number-scoped API key required.",
  inputSchema: {
    id: external_exports.string().min(1).describe("Template id"),
    force_local_delete: external_exports.boolean().optional().describe("Escape hatch for an orphaned local row: delete Pilot Status' copy even though Meta refused. The template SURVIVES on Meta (still consuming quota, name still reserved) and a later sync may bring the row back. Only set this after the user has seen the 409 and explicitly asked for a local-only delete.")
  },
  preview: (client, args) => client.delete(templateDeletePath(args), { query: { dry_run: true } }),
  execute: (client, args) => client.delete(templateDeletePath(args) + (args.force_local_delete ? "?force_local=true" : ""))
});
var templateTools = [
  templatesList,
  templatesCreate,
  templatesGet,
  templatesInsights,
  templatesUpdate,
  templatesSubmit,
  templatesSync,
  templatesDelete
];

// ../mcp-tools/dist/tools/flows.js
var FLOW_CATEGORIES = [
  "SIGN_UP",
  "SIGN_IN",
  "APPOINTMENT_BOOKING",
  "LEAD_GENERATION",
  "CONTACT_US",
  "CUSTOMER_SUPPORT",
  "SURVEY",
  "OTHER"
];
var categoriesField = external_exports.array(external_exports.enum(FLOW_CATEGORIES)).min(1).describe("One or more Meta Flow categories: " + FLOW_CATEGORIES.join(", ") + ". The list is Meta's and it is closed \u2014 an unlisted value is refused with 400 FLOW_CATEGORY_INVALID. Use OTHER when nothing fits rather than inventing a label.");
var flowIdField = external_exports.string().min(1).describe("LOCAL Flow id \u2014 the `id` field `flows_list` returns, NOT `metaFlowId`. Meta's id is read-only on this API and is accepted by no endpoint; the two are opaque strings, so sending the wrong one answers 404 FLOW_NOT_FOUND with nothing to say which mistake was made.");
var endpointKeyNumberIdField = external_exports.string().min(1).describe("WhatsApp number id (from numbers_list) whose Flow endpoint key this acts on. \u26A0\uFE0F It must be the SAME number the credential is scoped to: under a tenant-wide key or OAuth token pass that id here AND as the `whatsappNumberId` selector, identical. A mismatch is 404 FLOW_NUMBER_NOT_FOUND \u2014 which means 'that number is not this key's', NOT 'no key is configured'.");
var FLOW_ERRORS_NOTE = " Errors carry `{error, errorEN, code}` \u2014 read `code`, not the prose. 403 NUMBER_SCOPE_REQUIRED = the credential is tenant-wide and no number was selected; 422 FLOW_REQUIRES_META_NUMBER = the number is not a Meta Cloud API one (Flows do not exist on QR-paired numbers, and no retry fixes it); 404 FLOW_NOT_FOUND = no such Flow in this key's WABA; 400 FLOW_UNKNOWN_FIELDS = a field this endpoint does not accept was sent \u2014 these routes REFUSE unknown fields instead of ignoring them, so a 200 never hides a silently dropped parameter.";
var flowsList = defineTool({
  name: "flows_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the WhatsApp Flows of the WABA behind the key's number via GET /v1/flows, most recently updated first. Returns `{ flows, total, page, pageSize, totalPages }`; each row is `{ id, metaFlowId, name, metaStatus, healthStatus, categories, jsonVersion, clonedFromFlowId, supersededByFlowId, createdAt, updatedAt }`. \u26A0\uFE0F `id` is the LOCAL id and the ONLY id any other flows_* tool accepts; `metaFlowId` is Meta's and is read-only here. `metaStatus` (DRAFT | PUBLISHED | DEPRECATED | BLOCKED | THROTTLED, and null before the first sync) decides which tool applies: only a DRAFT can be changed (flows_update, flows_json_upload, flows_delete) or published (flows_publish); a PUBLISHED one can only be deprecated (flows_deprecate) or cloned (flows_create with `cloneFromFlowId`). Report the state before proposing an action. `healthStatus` is worth surfacing when a customer says a form stopped opening: the Flows Metrics API was discontinued on 2026-04-30 with no successor, so the webhook that fills this column is the last channel that ever says a Flow was throttled or that its public key died. `jsonVersion` is the Flow JSON version Meta compiled \u2014 Meta retires the oldest every few months, so an old value is a warning that the Flow will stop rendering. `clonedFromFlowId`/`supersededByFlowId` are the version chain: backwards from a clone, forwards from a deprecation. This listing NEVER carries the Flow's endpoint URL \u2014 that value is a credential and lives behind flows_endpoint_key_get. Number-scoped API key required." + FLOW_ERRORS_NOTE + UTC_NOTE,
  inputSchema: {
    ...paginationShape,
    pageSize: external_exports.number().int().min(1).max(100).optional().describe("items per page (default 30, max 100)")
  },
  handler: (client, args) => client.get("/v1/flows", { query: pickQuery(args, ["page", "pageSize"]) })
});
var flowsCreate = defineTool({
  name: "flows_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Create a Flow in DRAFT, or clone an existing one, via POST /v1/flows. Answers 201 `{ id, metaFlowId }` \u2014 keep `id`, it is what every other flows_* tool takes. The new Flow is EMPTY: creating it does not give it a form. The usual sequence is flows_create \u2192 flows_json_upload (the screens) \u2192 flows_publish (irreversible). \u26A0\uFE0F CLONING IS THE ONLY WAY TO EDIT A PUBLISHED FLOW. A published Flow is never editable again on Meta, so 'change the published form' means: clone it with `cloneFromFlowId`, edit the clone, publish the clone, then flows_deprecate the old one passing the clone's id as `supersededByFlowId`. Doing the clone without the deprecation leaves two live forms and no record of which supersedes which. The number and its WABA come from the API key: sending `whatsappNumberId`, `wabaId` or `metaWabaId` in the body is REFUSED (400 FLOW_NUMBER_FROM_KEY), not ignored \u2014 use the key of the number the Flow belongs on. Number-scoped API key required." + FLOW_ERRORS_NOTE,
  inputSchema: {
    name: external_exports.string().min(1).describe("Flow name as it appears in Meta's Flow Manager. Non-empty; a blank or whitespace-only name is refused with 400 FLOW_NAME_REQUIRED."),
    categories: categoriesField,
    cloneFromFlowId: external_exports.string().min(1).optional().describe("Clone this Flow instead of starting empty. It is the LOCAL id of the source (the `id` from flows_list), never its `metaFlowId` \u2014 a `metaFlowId` here answers 404 FLOW_NOT_FOUND. Omit the field entirely for a blank Flow: `null` is refused (400 FLOW_CLONE_SOURCE_INVALID), it is not read as 'no clone'. The created row records the origin as `clonedFromFlowId`.")
  },
  handler: (client, args) => client.post("/v1/flows", { body: args })
});
var flowsUpdate = defineTool({
  name: "flows_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Rename and/or recategorise a Flow that is still in DRAFT, via PATCH /v1/flows/{id}. Send `name`, `categories`, or both; sending neither is refused (400 FLOW_PATCH_EMPTY) rather than answered 200 over a no-op. Answers `{ ok: true, id }`. \u26D4 THIS TOOL CANNOT PUBLISH, DEPRECATE OR CHANGE STATE, and that is deliberate: publishing is irreversible, so it is not reachable from a general-purpose update. A `status` field here is refused with 400 FLOW_UNKNOWN_FIELDS \u2014 publishing is flows_publish, deprecating is flows_deprecate. Do not read that refusal as 'the Flow could not be published'. It does NOT change the Flow's screens either \u2014 the form itself is flows_json_upload. 409 FLOW_NOT_DRAFT when the Flow is already published: it can then only be cloned (flows_create with `cloneFromFlowId`). Number-scoped API key required." + FLOW_ERRORS_NOTE,
  inputSchema: {
    id: flowIdField,
    name: external_exports.string().min(1).optional().describe('New name. When sent it must be a non-empty string \u2014 `""` and whitespace are refused (400 FLOW_NAME_INVALID) rather than leaving the Flow nameless.'),
    categories: categoriesField.optional().describe("Replacement category list (it REPLACES the current one, it does not add to it). One or more of: " + FLOW_CATEGORIES.join(", "))
  },
  handler: (client, args) => {
    const { id, ...rest } = args;
    return client.patch(`/v1/flows/${encodeURIComponent(String(id))}`, { body: rest });
  }
});
var flowsJsonUpload = defineTool({
  name: "flows_json_upload",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Upload the Flow JSON \u2014 the screens, fields and navigation of the form \u2014 to a Flow still in DRAFT, via POST /v1/flows/{id}/json. This is what actually builds the form; flows_create only makes an empty shell. It REPLACES the Flow's whole JSON, it does not merge, and while the Flow is DRAFT it is reversible: upload another one. \u26D4 READ `validationErrors`, NOT ONLY THE STATUS. Meta answers its own upload with HTTP 200 and a list of errors when it REFUSES the JSON, so a status-only reading reports 'saved' over a Flow that silently kept the previous version. This endpoint turns that into 422 FLOW_JSON_INVALID carrying `validationErrors` \u2014 Meta's own list, verbatim and untranslated, naming the line and the refused component. A success is 200 with `{ id, validationErrors: [] }`; treat a non-empty list as a FAILED upload and show the entries to the user rather than paraphrasing them. `flowJson` is a STRING, not an object: Meta validates the text, so re-serialising it would move the positions its errors point at. 409 FLOW_NOT_DRAFT once the Flow is published \u2014 clone it (flows_create with `cloneFromFlowId`) to make a new version. This does NOT publish: the Flow stays a DRAFT until flows_publish. Number-scoped API key required." + FLOW_ERRORS_NOTE,
  inputSchema: {
    id: flowIdField,
    flowJson: external_exports.string().min(1).describe("The COMPLETE Flow JSON, as a string (e.g. the contents of a .json file). Not an object, and not a fragment \u2014 it replaces the Flow's entire JSON. Empty or whitespace is refused with 400 FLOW_JSON_REQUIRED before anything reaches Meta.")
  },
  handler: (client, args) => client.post(`/v1/flows/${encodeURIComponent(String(args.id))}/json`, {
    body: { flowJson: args.flowJson }
  })
});
var flowsPublish = defineTool({
  name: "flows_publish",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "\u26D4 IRREVERSIBLE \u2014 THERE IS NO UNPUBLISH. Publishing freezes the Flow on Meta forever: a published Flow can never be edited again, its JSON can never be replaced, and the only way to change anything afterwards is to CLONE it into a different Flow with a different id (flows_create with `cloneFromFlowId`, then flows_deprecate this one naming the clone as `supersededByFlowId`). Nothing on this API, in the dashboard, or at Meta undoes it. Call it only when the user has explicitly asked for THIS Flow to go live; never to 'save', to 'finish', to 'apply' a JSON upload, or because a Flow looks ready. If you are inferring the intent rather than reading it, stop and ask. POST /v1/flows/{id}/publish, answering `{ flowId, published: true }`. `confirm` has NO default and must be exactly the boolean `true`; anything else \u2014 missing, `\"false\"`, `1`, an empty body \u2014 is refused with 400 FLOW_PUBLISH_REQUIRES_CONFIRMATION and NOTHING is published. That flag is your acknowledgement that the user asked for this; do not set it to satisfy the schema. Publish LAST: verify the JSON with flows_json_upload first, because after this call the JSON is sealed. 409 FLOW_NOT_DRAFT means it is already published \u2014 that is not a transient error and resending will never succeed. Number-scoped API key required." + FLOW_ERRORS_NOTE,
  inputSchema: {
    id: flowIdField,
    confirm: zBool.describe("REQUIRED, no default, and it must be `true`. Sending it asserts that the user asked for this specific Flow to be published and understands it can never be undone. `false` (and any other value) is a refusal: the route answers 400 FLOW_PUBLISH_REQUIRES_CONFIRMATION and publishes nothing.")
  },
  handler: (client, args) => client.post(`/v1/flows/${encodeURIComponent(String(args.id))}/publish`, {
    body: { confirm: args.confirm }
  })
});
var flowsDeprecate = defineTool({
  name: "flows_deprecate",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Retire a PUBLISHED Flow from circulation via POST /v1/flows/{id}/deprecate, marking it DEPRECATED on Meta. Answers `{ flowId, deprecated: true, supersededBy }`. \u26A0\uFE0F NOT THE SAME AS flows_delete, and the two names are the easiest confusion on this surface. Deprecating MARKS and KEEPS: the Flow stays in flows_list and the forms customers already submitted stay readable through flows_responses_list, inside their retention window. Deleting ERASES, and only ever works on a DRAFT. So: a published Flow the user wants 'removed' is a deprecation \u2014 flows_delete would answer 409 FLOW_NOT_DRAFT, and reporting that as 'it cannot be removed' is wrong. This API has no un-deprecate route: treat it as one-way and confirm the intent before calling. `supersededByFlowId` is OPTIONAL and it is the LOCAL id of the replacement Flow \u2014 pass it whenever the retirement is a clone-and-replace, because that pointer plus `clonedFromFlowId` is the ONLY record tying the versions of one form together over time; publishing being irreversible, versions are all a Flow has. Omit it when nothing replaces the Flow. The successor must belong to the same tenant, otherwise 404 FLOW_NOT_FOUND. The echoed `supersededBy` (null when none was sent) is how you verify it was recorded \u2014 check it rather than assuming the 200 covered it. Number-scoped API key required." + FLOW_ERRORS_NOTE,
  inputSchema: {
    id: flowIdField,
    supersededByFlowId: external_exports.string().min(1).optional().describe("LOCAL id of the Flow that replaces this one (from flows_list), never a `metaFlowId` \u2014 a Meta id names no row of ours and the version chain would end there. Omit the field for a retirement with no successor; an empty string is refused (400 FLOW_DEPRECATE_INVALID_SUCCESSOR), it is NOT read as 'no successor'.")
  },
  handler: (client, args) => client.post(`/v1/flows/${encodeURIComponent(String(args.id))}/deprecate`, {
    body: args.supersededByFlowId === void 0 ? {} : { supersededByFlowId: args.supersededByFlowId }
  })
});
var flowsDelete = defineTool({
  name: "flows_delete",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "\u26D4 ERASES A DRAFT FLOW, IRREVERSIBLY. DELETE /v1/flows/{id} removes the Flow from Meta AND deletes our row: it disappears from flows_list and nothing restores it. \u26A0\uFE0F IT IS NOT flows_deprecate, however similar the names sound. This tool DELETES and works ONLY on a DRAFT \u2014 Meta's own rule. flows_deprecate MARKS a PUBLISHED Flow as retired without erasing anything, leaving the row listable and its submitted responses readable. Pick by the Flow's `metaStatus` from flows_list: DRAFT \u2192 this tool; PUBLISHED \u2192 flows_deprecate. Calling this on a published Flow answers 409 FLOW_NOT_DRAFT and deletes nothing; that is a signal to offer the deprecation, not a failure to report as 'the Flow could not be deleted'. A draft was never sent to anyone, so no submitted response depends on it \u2014 which is why erasing it is allowed here and never allowed for a published Flow. 404 FLOW_NOT_FOUND covers both 'not in this key's WABA' and the non-obvious case of a local row that was never pushed to Meta (`metaFlowId: null`), where there is nothing on Meta's side to delete. `id` is the LOCAL id. This route takes no body and no query parameter: `?whatsappNumberId=` is REFUSED (400 FLOW_NUMBER_FROM_KEY) instead of quietly deleting the key's own number's Flow. Number-scoped API key required." + FLOW_ERRORS_NOTE,
  inputSchema: {
    id: flowIdField
  },
  handler: (client, args) => client.delete(`/v1/flows/${encodeURIComponent(String(args.id))}`)
});
var flowsResponsesList = defineTool({
  name: "flows_responses_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the forms customers submitted to ONE Flow, newest first, via GET /v1/flows/{id}/responses. Returns `{ responses, total, page, pageSize, totalPages }` and each row is `{ id, flowId, contactPhone, flowToken, externalMessageId, response, media, submitted, receivedAt, expiresAt }`. \u26D4 ON A `data_exchange` FLOW THE ANSWERS ARE IN `submitted`, NOT IN `response` \u2014 READ IT BEFORE TELLING ANYONE NOTHING WAS SUBMITTED. `response` is what the CUSTOMER'S OWN endpoint returned, and Meta's completion payload carries only the `flow_token`, so on such a Flow `response` is empty EVEN ON A NUMBER THAT STORES EVERYTHING. It is parsed for you (Meta delivers a JSON string) and is `null` on a RELAY_ONLY number, when the stored bytes are not an object, or when Meta sent no payload at all \u2014 one bad row costs a field, never the page. `submitted` is what the PERSON typed, screen by screen: one `{ screen, at, data, omitted }` entry per `data_exchange`, in order, and a repeated screen is someone who walked back and submitted it again rather than a duplicate. Nothing is ever truncated in silence \u2014 `omitted` says why `data` is `null`: `DATA_TOO_LARGE` (that one exchange), `LIMIT_REACHED` (the per-form ceiling was hit HERE and every exchange after it went unstored, so it is always the last entry) or `UNREADABLE`. `media` is the files attached inside the form, and those are NOT in `response` either \u2014 what `response` would hold is a reference to Meta's CDN, which Meta erases after 20 days, so these re-hosted `{ field, fileName, mimeType, sizeBytes, status, url }` rows are the only way to the bytes. `url` already works while `status` is `PENDING` (it waits for the transfer and redirects), so do not withhold it until `STORED`; it is `null` only for a deployment that cannot sign a link, a file Meta sent no `media_id` for, or a RELAY_ONLY number \u2014 NEVER because the transfer is unfinished. \u26A0\uFE0F `media` and `submitted` are ALWAYS arrays here, `[]` when empty. The `flow.response_received` webhook carries the same two lists \u2014 under `flowMedia` and `submitted` \u2014 as `null` and NEVER `[]`, so a branch written for one shape does not fire on the other. And `[]` is not 'the person typed nothing': a NAVIGATE-only Flow calls no endpoint (its answers really are all in `response`), a RELAY_ONLY number captures none, and neither does a submission from before this was collected. `externalMessageId` is Meta's `wamid`, which is what joins onto `externalMessageId` on /v1/messages \u2014 it is NOT a local message id. `contactPhone` is `null` when the phone is no longer ours to publish (its retention window closed, or the session behind the token was pruned); the answer itself is still listed and still counted, so a null phone is not a missing response. \u26A0\uFE0F TWO WAYS THIS PAGE CAN BE INCOMPLETE, and both matter before you tell a user how many people replied. (a) `notice: \"FLOW_RESPONSES_WINDOW_TRUNCATED\"` on the page means the Flow has minted more sends than one request correlates (ceiling 10,000 sessions) \u2014 say the answer is PARTIAL, never present the count as the total. (b) responses are stored with a TTL and expired rows are excluded here, so an old submission is gone rather than hidden. `id` is the LOCAL Flow id; a Flow in another WABA \u2014 including another WABA of the same tenant \u2014 answers 404 FLOW_NOT_FOUND and no response is read. Requires `flows:read`. Number-scoped API key required." + FLOW_ERRORS_NOTE + UTC_NOTE,
  inputSchema: {
    id: flowIdField,
    ...paginationShape,
    pageSize: external_exports.number().int().min(1).max(100).optional().describe("items per page (default 30, max 100)")
  },
  handler: (client, args) => client.get(`/v1/flows/${encodeURIComponent(String(args.id))}/responses`, {
    query: pickQuery(args, ["page", "pageSize"])
  })
});
var flowsEndpointKeyGet = defineTool({
  name: "flows_endpoint_key_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "\u26D4 RETURNS A CREDENTIAL. Read the state of a number's `data_exchange` endpoint keypair via GET /v1/numbers/{id}/flow-endpoint-key. The `endpointUrl` in the answer IS a secret: Meta signs nothing and sends no key, so our endpoint authenticates a caller purely by decrypting the body \u2014 and the other half of that pair, the public key, is published by this very response and by Meta. Anyone holding the URL plus the public key can forge a request we will decrypt and forward to the customer's webhook carrying OUR signature. Treat it as a password: hand it to the user only when they asked to configure the endpoint, and never echo it into a summary, a log, a ticket or any other tool call. It is deliberately absent from flows_list for the same reason. Answers `{ configured, publicKey, uploadedAt, endpointUrl, metaStatus }`. \u26D4 `metaStatus` HAS FOUR VALUES AND `UNKNOWN` IS NOT `NOT_SET`. VALID = Meta holds the key we hold. MISMATCH = Meta holds a DIFFERENT key: this is the failure with no other symptom \u2014 every `data_exchange` Flow on the number is failing right now and nothing else reports it. NOT_SET = Meta says it holds no key. UNKNOWN = we could not ASK Meta (a transient Graph failure), which says nothing about the key. Never treat UNKNOWN as NOT_SET and never recommend a rotation on it: rotating replaces the key Meta holds and breaks every Flow on the number. `uploadedAt: null` with `configured: true` means a pair exists here that Meta never accepted \u2014 flows_endpoint_key_rotate RESUMES that one instead of minting a new one. The private half is never returned by anything. Requires `flows:manage` (ADMIN and up), which is stricter than the `flows:read` of the listings precisely because of the URL. Number-scoped API key required." + FLOW_ERRORS_NOTE + UTC_NOTE,
  inputSchema: {
    numberId: endpointKeyNumberIdField
  },
  handler: (client, args) => client.get(`/v1/numbers/${encodeURIComponent(String(args.numberId))}/flow-endpoint-key`)
});
var flowsEndpointKeyRotate = defineTool({
  name: "flows_endpoint_key_rotate",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "\u26D4 DESTRUCTIVE WHENEVER A KEY IS ALREADY REGISTERED \u2014 it REPLACES it, it does not add one. Meta holds exactly ONE public key per phone number, so registering a new one burns the current one, and every `data_exchange` Flow on that number stops opening the moment Meta accepts the change. The customer's symptom is a form that no longer loads; there is NO error on our side and no alert \u2014 the endpoint simply answers 421 to a body encrypted for a key we no longer hold. This call wears the face of a creation and is a destruction; the only difference between the two cases is whether a key is already live. \u26A0\uFE0F FIND OUT WHICH CASE YOU ARE IN BEFORE CALLING: flows_endpoint_key_get. `uploadedAt: null` \u2192 nothing of ours is live at Meta, so this is the harmless first-time generate (or a RESUME that re-uploads the same stored public half), and `confirm` is not needed. `uploadedAt` set \u2192 a live key is about to be destroyed, and the route demands `confirm: true`, refusing anything else with 400 FLOW_ENDPOINT_KEY_REQUIRES_CONFIRMATION. Get that confirmation from the user, having told them what breaks; do not send the flag to get past the error. POST /v1/numbers/{id}/flow-endpoint-key generates the keypair, stores the private half encrypted, registers the public half with Meta, and answers the same shape as flows_endpoint_key_get plus `replaced`. \u26A0\uFE0F READ `replaced`: `false` = a key now exists where none was live; `true` = the key that was working is gone. A 200 alone does not distinguish them. \u26D4 The answer carries `endpointUrl`, which is a CREDENTIAL \u2014 see flows_endpoint_key_get. Rotating the KEY does NOT rotate that URL's token, so this is not a way to recover from a leaked URL; it only destroys the key. 500 FLOW_ENDPOINT_KEY_UNAVAILABLE means the server is not configured to store the private half safely \u2014 a deployment fault the user cannot fix by retrying, so report it as 'contact support' rather than looping. Requires `flows:manage` (ADMIN and up). Number-scoped API key required." + FLOW_ERRORS_NOTE + UTC_NOTE,
  inputSchema: {
    numberId: endpointKeyNumberIdField,
    confirm: zBool.optional().describe("REQUIRED \u2014 and only required \u2014 when the number ALREADY has a key registered with Meta (`uploadedAt` non-null in flows_endpoint_key_get). It must be exactly `true`; it has no default. Sending it asserts that the user was told the current key is destroyed and every `data_exchange` Flow on the number stops working until each one is reconfigured. Omit it for the first-time generate.")
  },
  handler: (client, args) => client.post(`/v1/numbers/${encodeURIComponent(String(args.numberId))}/flow-endpoint-key`, {
    body: args.confirm === void 0 ? {} : { confirm: args.confirm }
  })
});
var flowTools = [
  flowsList,
  flowsCreate,
  flowsUpdate,
  flowsJsonUpload,
  flowsPublish,
  flowsDeprecate,
  flowsDelete,
  flowsResponsesList,
  flowsEndpointKeyGet,
  flowsEndpointKeyRotate
];

// ../mcp-tools/dist/tools/branding.js
var hexColor2 = external_exports.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a #RRGGBB hex color");
var httpsUrl = external_exports.string().url().max(2048).refine((u) => u.startsWith("https://"), "must be an https URL");
var brandingGet = defineTool({
  name: "branding_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get the tenant's white-label branding (connect/remote-pairing pages) via GET /v1/branding. Tenant-scoped API key required.",
  inputSchema: {},
  handler: (client) => client.get("/v1/branding")
});
var brandingUpsert = defineTool({
  name: "branding_upsert",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Create or update tenant white-label branding via PUT /v1/branding. Send null to clear a field, omit a field to leave it unchanged. Tenant-scoped API key required.",
  inputSchema: {
    logoUrl: httpsUrl.nullish(),
    primaryColor: hexColor2.nullish(),
    backgroundColor: hexColor2.nullish(),
    companyName: external_exports.string().max(60).nullish(),
    subtitle: external_exports.string().max(120).nullish(),
    supportUrl: httpsUrl.nullish(),
    defaultRedirectUrl: httpsUrl.nullish(),
    hidePilotStatusBranding: zBool.optional()
  },
  handler: (client, args) => client.put("/v1/branding", { body: args })
});
var brandingTools = [brandingGet, brandingUpsert];

// ../mcp-tools/dist/tools/analytics.js
var analyticsDashboard = defineTool({
  name: "analytics_dashboard",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get message analytics (sent/delivered/read/failed series + totals) for the key's WhatsApp number via GET /v1/analytics/dashboard. Day buckets default to UTC \u2014 pass `timezone` (IANA, e.g. America/Sao_Paulo) to bucket in the user's zone. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {
    period: external_exports.enum(["7d", "30d", "90d"]).optional().describe("Reporting window (default 30d)"),
    timezone: external_exports.string().optional().describe("IANA timezone for day bucketing (default UTC); ask the user their timezone")
  },
  handler: (client, args) => client.get("/v1/analytics/dashboard", {
    query: pickQuery(args, ["period", "timezone"])
  })
});
var analyticsTools = [analyticsDashboard];

// ../mcp-tools/dist/tools/api-keys.js
var apiKeysList = defineTool({
  name: "api_keys_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the tenant's per-number API keys via GET /v1/api-keys (TENANT-only). One entry per number: `{ numberId, number, displayName, keyId, keyLast4, key, revealable }`, where `key` is the real usable value and `revealable` says whether it could be recovered. The result DOES contain usable `key` values \u2014 treat it as a secret and never echo it into a chat transcript or a log; show a key to the user only when they asked for it. Keys revealed here stay valid after this connection is revoked: only regenerating a number's key (api_keys_regenerate_number) invalidates it. If the user needs a key value and this call 403s, do NOT send them to the dashboard's API Keys screen: it shows a number's existing key only masked (prefix + last 4 characters; a key appears in clear there only once, right after it is regenerated). The only dashboard view that shows a number's ps_ key in clear is the native setup kit of the Chatwoot integration screen, and only to the workspace OWNER (`apikeys:reveal`). Tell them to ask the workspace owner, or to rotate the number's key with api_keys_regenerate_number \u2014 which INVALIDATES the current one, so confirm before suggesting it." + OAUTH_SECRET_OWNER_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/api-keys")
});
var apiKeysRegenerateNumber = defineTool({
  name: "api_keys_regenerate_number",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: false
  },
  description: "Regenerate (rotate) the default API key of ONE WhatsApp number via POST /v1/api-keys (TENANT-scoped). Pilot Status keeps a single default key per number \u2014 there is no 'create another key' concept, only regenerate. The number's previous key is immediately revoked and the new raw key is returned exactly once (store it now). This does NOT regenerate the tenant's own key. Pass the target number as `whatsappNumberId`. Confirm with the user before calling: every integration using the old key stops at once. The new key outlives this connection's revocation \u2014 revoking the connector does not revoke it." + OAUTH_SECRET_OWNER_NOTE,
  inputSchema: {
    whatsappNumberId: external_exports.string().min(1).describe("WhatsApp number id whose default API key should be regenerated")
  },
  handler: (client, args) => client.post("/v1/api-keys", { body: { whatsappNumberId: args.whatsappNumberId } })
});
var apiKeyTools = [apiKeysList, apiKeysRegenerateNumber];

// ../mcp-tools/dist/tools/subscription.js
var extraNumbersGet = defineTool({
  name: "subscription_extra_numbers_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Preview the cost of buying N extra WhatsApp number(s) via GET /v1/subscription/extra-numbers. Tenant-scoped API key required.",
  inputSchema: {
    quantity: external_exports.number().int().min(1).optional().describe("How many extra numbers to preview (default 1)")
  },
  handler: (client, args) => client.get("/v1/subscription/extra-numbers", {
    query: pickQuery(args, ["quantity"])
  })
});
var extraNumbersAdd = defineTool({
  name: "subscription_extra_numbers_add",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Purchase N extra WhatsApp number(s) via POST /v1/subscription/extra-numbers. FREE plans convert to On Demand and require confirm:true. Returns a checkout URL if no saved card. Tenant-scoped API key required.",
  inputSchema: {
    quantity: external_exports.number().int().min(1).optional().describe("How many extra numbers to buy (default 1)"),
    confirm: zBool.optional().describe("Required (true) when the purchase converts a FREE plan to On Demand")
  },
  handler: (client, args) => client.post("/v1/subscription/extra-numbers", { body: args })
});
var extraNumbersRemove = defineTool({
  name: "subscription_extra_numbers_remove",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "SCHEDULE the return of N paid extra WhatsApp number slot(s) for the NEXT billing cycle via DELETE /v1/subscription/extra-numbers. Paid capacity is a 30-day entitlement: nothing changes this cycle (no refund) \u2014 you keep the slots until the period ends, and the reduction only applies at rollover, when the next cycle starts charging less. Editable: calling again overwrites the scheduled target; cancel with subscription_extra_numbers_cancel_scheduled. Deleting a number does NOT reduce paid capacity \u2014 it only frees the slot to reconnect another number. Returns 409 NUMBER_LIMIT_EXCEEDED if the target would drop below currently connected numbers. Tenant-scoped API key required.",
  inputSchema: {
    quantity: external_exports.number().int().min(1).optional().describe("How many extra number slots to schedule for release next cycle (default 1)")
  },
  handler: (client, args) => client.delete("/v1/subscription/extra-numbers", { body: args })
});
var extraNumbersCancelScheduled = defineTool({
  name: "subscription_extra_numbers_cancel_scheduled",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Cancel a previously scheduled paid extra-number capacity reduction via DELETE /v1/subscription/extra-numbers/schedule. The next cycle then keeps the current paid capacity. No-op if nothing is scheduled. Tenant-scoped API key required.",
  inputSchema: {},
  handler: (client) => client.delete("/v1/subscription/extra-numbers/schedule")
});
var subscriptionTools = [
  extraNumbersGet,
  extraNumbersAdd,
  extraNumbersRemove,
  extraNumbersCancelScheduled
];

// ../mcp-tools/dist/tools/media.js
var mediaGet = defineTool({
  name: "media_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Download a WhatsApp (Meta Cloud API) media object via GET /v1/media/{mediaId}. The mediaId comes from an inbound message's `media.id` (surfaced by messages_unread, messages_group, and message_get on META numbers). Returns { url, mimeType, fileName }: `url` is a hosted (S3) link to the media bytes. Requires the Meta phone number id (phoneNumberId) that received the media. Number-scoped: pass whatsappNumberId (or use a number-scoped key).",
  inputSchema: {
    mediaId: external_exports.string().min(1).describe("Meta media id (from an inbound message's media payload)"),
    phoneNumberId: external_exports.string().min(1).describe("Meta phone number id (metaPhoneId) of the number that received the media")
  },
  handler: async (client, args) => {
    const res = await client.get(`/v1/media/${encodeURIComponent(String(args.mediaId))}`, {
      query: { phoneNumberId: String(args.phoneNumberId) }
    });
    if (res && typeof res === "object" && "base64" in res) {
      const { base64: _base64, ...rest } = res;
      return rest;
    }
    return res;
  }
});
var mediaTools = [mediaGet];

// ../mcp-tools/dist/tools/billing.js
function presentFields(args, keys) {
  const body = {};
  for (const key of keys) {
    if (args[key] !== void 0)
      body[key] = args[key];
  }
  return body;
}
var billingCheckout = defineTool({
  name: "billing_checkout",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Start a payment via POST /v1/billing/checkout. purpose 'wallet_topup' (requires `amount`, in the account currency) tops up the pre-paid wallet; purpose 'add_card' returns a hosted page to save a card on file. `method` (wallet_topup only): 'card' (default) returns a hosted checkout `url` \u2014 give it to the user to open in a browser; 'pix' (BRL workspaces only, otherwise 400 PIX_NOT_ELIGIBLE) returns { orderId, status: 'pending', amount, currency, pix: { transactionId, copyPaste, qrCode, expiresAt } } \u2014 show the user `copyPaste` (the Pix copy-and-paste code) to pay in their bank app. successUrl/cancelUrl only apply to card checkouts: sending them with method 'pix', or `method` with 'add_card', is 400 FIELD_NOT_APPLICABLE. NO charge happens until a human pays. Both wallet_topup methods return `orderId`: poll it with billing_topups_get to know when the wallet was credited. Account-level: requires full-account access (not available for a per-number connection); workspace OWNER." + UTC_NOTE,
  inputSchema: {
    purpose: external_exports.enum(["wallet_topup", "add_card"]).describe("What the payment is for"),
    amount: external_exports.number().positive().optional().describe("Amount to add to the wallet, in the account currency (required for wallet_topup)"),
    method: external_exports.enum(["card", "pix"]).optional().describe("wallet_topup only: 'card' (default, hosted checkout URL) or 'pix' (BRL only, returns a Pix copy-and-paste code and QR image)"),
    successUrl: external_exports.string().url().optional().describe("Card checkouts only: where to redirect the user after success (optional)"),
    cancelUrl: external_exports.string().url().optional().describe("Card checkouts only: where to redirect the user if they cancel (optional)")
  },
  handler: (client, args) => client.post("/v1/billing/checkout", {
    body: presentFields(args, ["purpose", "amount", "method", "successUrl", "cancelUrl"])
  })
});
var billingTopupsGet = defineTool({
  name: "billing_topups_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Read the status of a wallet top-up order via GET /v1/billing/topups/{topupId} \u2014 the `orderId` returned by billing_checkout (purpose 'wallet_topup', card or pix). Returns { topup: { id, status (pending | paid | expired | failed), amount, currency, method (pix | card), provider, createdAt, paidAt, expiresAt } }. `paid` means the wallet was credited. Read-only: it never asks the payment provider, so polling is cheap \u2014 but poll sparingly (every few seconds at most). A Pix past `expiresAt` that was not paid reads `expired`. 404 TOPUP_NOT_FOUND for an unknown id or another workspace's order. Account-level: requires full-account access (billing:read)." + UTC_NOTE,
  inputSchema: {
    topupId: external_exports.string().min(1).describe("Top-up order id (the `orderId` returned by billing_checkout)")
  },
  handler: (client, args) => client.get(`/v1/billing/topups/${encodeURIComponent(String(args.topupId))}`)
});
var billingTools = [billingCheckout, billingTopupsGet];

// ../mcp-tools/dist/tools/webhooks.js
var LEAD_RECEIVED_OPT_IN_NOTE = ' `lead.received` (Meta Lead Ads leads, with the person\'s name, e-mail and phone) is OPT-IN ONLY: "*" does NOT include it \u2014 list "lead.received" by name (alongside "*" if you want both).';
var SECRET_RECOVERY_NOTE = "it is shown only once, in the webhooks_create response; if it was lost (or the webhook predates 2026-09-15 and has hasSecret=false), webhooks_rotate_secret mints a new one.";
var webhooksList = defineTool({
  name: "webhooks_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the WhatsApp number's webhooks via GET /v1/webhooks. Returns each webhook's id, name, url, events, active flag, lastTriggered, whatsappNumberIds, hasSecret and the delivery circuit status (circuitOpen, circuitOpenedAt, heldCount, droppedCount). The signing secret itself is never returned \u2014 " + SECRET_RECOVERY_NOTE + " A webhook with circuitOpen=true is PAUSED by the circuit breaker: resume it with webhooks_reactivate. Pick the relevant webhook id, then call webhook_events to inspect its recent delivery attempts. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/webhooks")
});
var webhookEvents = defineTool({
  name: "webhook_events",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Return recent delivery events (received attempts) for one webhook via GET /v1/webhooks/{id}/logs. Each event has event, status (SUCCESS|FAILED), statusCode, payload, response, durationMs, and createdAt. Use webhooks_list first to find the id. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Webhook id (from webhooks_list)"),
    limit: external_exports.number().int().min(1).max(50).optional().describe("Max events to return (1\u201350)"),
    event: external_exports.string().min(1).optional().describe("Filter to a single event type")
  },
  handler: (client, args) => client.get(`/v1/webhooks/${encodeURIComponent(String(args.id))}/logs`, {
    query: pickQuery(args, ["limit", "event"])
  })
});
var webhooksCreate = defineTool({
  name: "webhooks_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false
  },
  description: "Create a webhook on the WhatsApp number via POST /v1/webhooks. The webhook is scoped to the key's number (with a tenant/OAuth token pass whatsappNumberId to pick it). `events` picks which event types dispatch to the URL \u2014 an empty/omitted list dispatches NOTHING (there is no implicit subscribe-to-all; use webhook event names like message.received, or \"*\" for every event EXCEPT lead.received); events the number's provider cannot emit are silently dropped." + LEAD_RECEIVED_OPT_IN_NOTE + " Returns the created webhook (id, name, url, events, active, hasSecret) plus `secret`, the HMAC key of the x-pilot-status-signature header, in clear \u2014 returned ONLY in this creation response: show it to the user once and tell them to store it now, because no read returns it again. A lost secret is recovered with webhooks_rotate_secret, which mints a new one. Not idempotent: each call creates another webhook." + OAUTH_SECRET_AUDIT_NOTE + UTC_NOTE,
  inputSchema: {
    url: external_exports.string().url().describe("HTTPS endpoint that will receive the event payloads"),
    name: external_exports.string().min(1).max(100).optional().describe("Display name (defaults to the URL hostname)"),
    events: external_exports.array(external_exports.string().min(1)).optional().describe('Event types to subscribe to (e.g. ["message.received"]); "*" = every event except lead.received, which must be listed by name. Empty = dispatches nothing')
  },
  handler: (client, args) => client.post("/v1/webhooks", {
    body: {
      url: args.url,
      ...args.name !== void 0 ? { name: args.name } : {},
      ...args.events !== void 0 ? { events: args.events } : {}
    }
  })
});
var webhookGet = defineTool({
  name: "webhook_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Fetch ONE webhook by id via GET /v1/webhooks/{id}. Returns id, name, url, events, active, lastTriggered, whatsappNumberIds, hasSecret and the delivery circuit status (circuitOpen, circuitOpenedAt, circuitSuccessPct, heldCount, droppedCount). The signing secret itself is never returned \u2014 " + SECRET_RECOVERY_NOTE + " circuitOpen=true means deliveries are paused: resume them with webhooks_reactivate. Use webhooks_list to find the id. Number-scoped API key required." + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Webhook id (from webhooks_list)")
  },
  handler: (client, args) => client.get(`/v1/webhooks/${encodeURIComponent(String(args.id))}`)
});
var webhooksUpdate = defineTool({
  name: "webhooks_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: `Update a webhook via PATCH /v1/webhooks/{id}. Any subset of: name, url, active (false pauses delivery without deleting), events (REPLACES the full subscription list \u2014 empty array = dispatches nothing, "*" = every event except lead.received; events the number's provider cannot emit are silently dropped).` + LEAD_RECEIVED_OPT_IN_NOTE + " The webhook's WhatsApp number cannot be changed \u2014 delete and recreate instead. Returns the updated webhook (secret never returned)." + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Webhook id (from webhooks_list)"),
    name: external_exports.string().min(1).max(100).optional().describe("New display name"),
    url: external_exports.string().url().optional().describe("New endpoint URL"),
    active: zBool.optional().describe("false = pause deliveries, true = resume"),
    events: external_exports.array(external_exports.string().min(1)).optional().describe('Full replacement list of event subscriptions (e.g. ["message.received"]); "*" = every event except lead.received, which must be listed by name')
  },
  handler: (client, args) => {
    const body = {};
    for (const key of ["name", "url", "active", "events"]) {
      if (args[key] !== void 0)
        body[key] = args[key];
    }
    return client.patch(`/v1/webhooks/${encodeURIComponent(String(args.id))}`, { body });
  }
});
var webhooksDelete = defineTool({
  name: "webhooks_delete",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "PERMANENTLY delete a webhook via DELETE /v1/webhooks/{id}. Irreversible: the subscription and its delivery logs are removed (the endpoint simply stops receiving events; nothing is sent to it). To pause deliveries without losing the webhook, prefer webhooks_update with active=false. Confirm with the user before calling unless they explicitly asked to delete." + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Webhook id (from webhooks_list)")
  },
  handler: (client, args) => client.delete(`/v1/webhooks/${encodeURIComponent(String(args.id))}`)
});
var webhooksRotateSecret = defineTool({
  name: "webhooks_rotate_secret",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: false
  },
  description: "Mint a NEW signing secret for a webhook via POST /v1/webhooks/{id}/rotate-secret. Returns { id, hasSecret: true, secret } \u2014 the secret (HMAC key of the x-pilot-status-signature header) is in clear and is shown ONLY in this response: show it to the user once and tell them to store it right away, because no read ever returns it. ROTATION IS IMMEDIATE AND HAS NO OVERLAP WINDOW: the old secret stops verifying the moment this returns (deliveries already in flight may still be signed with it), so the receiver must switch to the new value at once \u2014 accept both for a short window on the receiving side, or rotate when the number is quiet. This is also the ONLY way to obtain a secret for a webhook created before 2026-09-15 (hasSecret=false, deliveries go unsigned until a secret is minted) and the only way to recover a lost or leaked secret. Each call replaces the secret again \u2014 not idempotent. Needs webhooks:manage (ADMIN or OWNER). A webhook not visible to the credential is 404 WEBHOOK_NOT_FOUND. Confirm with the user before calling unless they explicitly asked to rotate." + OAUTH_SECRET_AUDIT_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Webhook id (from webhooks_list)")
  },
  handler: (client, args) => client.post(`/v1/webhooks/${encodeURIComponent(String(args.id))}/rotate-secret`)
});
var webhooksReactivate = defineTool({
  name: "webhooks_reactivate",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Resume deliveries to a webhook PAUSED by the circuit breaker via POST /v1/webhooks/{id}/reactivate (no body). The breaker opens when a destination keeps failing (success rate at or below 20% over the recent deliveries) and then holds new events instead of sending them \u2014 webhooks_list and the single-webhook read show it as circuitOpen=true, with heldCount (events retained, kept up to 48h) and droppedCount (events lost because retention was full). Reactivating closes the circuit and releases the held events in order, paced, so fix the receiving endpoint FIRST or it will trip again. This is not webhooks_update active=true: `active` is the user's own on/off switch, the circuit is the automatic pause. Returns { ok, released, stillHeld, circuitOpen, circuitOpenedAt, circuitSuccessPct, heldCount, droppedCount }: `released` events were brought forward now; `stillHeld` ones (beyond the first 1000) leave on their own hourly retry. Idempotent: on a webhook that is already delivering it returns 200 with released: 0. Needs webhooks:manage (ADMIN or OWNER). A webhook not visible to the credential is 404 WEBHOOK_NOT_FOUND." + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Webhook id (from webhooks_list)")
  },
  handler: (client, args) => client.post(`/v1/webhooks/${encodeURIComponent(String(args.id))}/reactivate`)
});
var webhookTools = [
  webhooksList,
  webhookGet,
  webhooksCreate,
  webhooksUpdate,
  webhooksDelete,
  webhookEvents,
  webhooksRotateSecret,
  webhooksReactivate
];

// ../mcp-tools/dist/tools/calls.js
var callIdArg = external_exports.string().min(1).describe("Call id \u2014 the Pilot Status id (call_...) OR the provider call id (Meta wacid... / Evolution GO CallID)");
var callInitiate = defineTool({
  name: "call_initiate",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Start a business-initiated WhatsApp voice call (BIC) via POST /v1/calls. Works on Meta Cloud API and web (Pilot Status) numbers. Meta: body { to, sdp } where sdp is the RFC 8866 OFFER produced by a WebRTC client (business side must use a=setup:active), and a prior user call permission is required (otherwise Meta 138006 \u2192 META_CALL_PERMISSION_REQUIRED \u2014 use call_permission_request first). Web numbers: body { to } only \u2014 NO sdp (media is handled server-side), no permission step and no Meta billing. Returns { id, externalCallId, status }. Billing: Meta BIC minutes are charged by Meta directly on the WABA (6s pulses, only when answered); Pilot Status does not charge.",
  inputSchema: {
    to: external_exports.string().min(1).describe("User phone to call (E.164, e.g. +5511999999999)"),
    sdp: external_exports.string().min(1).optional().describe("SDP offer (RFC 8866) from your WebRTC client \u2014 REQUIRED for Meta numbers, OMIT for web (Pilot Status) numbers"),
    bizOpaqueCallbackData: external_exports.string().optional().describe("Opaque data echoed back on the call.ended webhook")
  },
  handler: (client, args) => client.post("/v1/calls", { body: args })
});
var callsList = defineTool({
  name: "calls_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the bound number's WhatsApp voice calls via GET /v1/calls, newest first. limit 1\u2013100 (default 25); before = ISO 8601 cursor (only calls created strictly before that instant). DTOs never include SDPs. Meta Cloud API and web (Pilot Status) numbers.",
  inputSchema: {
    limit: external_exports.number().int().min(1).max(100).optional().describe("Page size (default 25)"),
    before: external_exports.string().optional().describe("ISO 8601 cursor \u2014 only calls created strictly before this instant")
  },
  handler: (client, args) => client.get("/v1/calls", { query: pickQuery(args, ["limit", "before"]) })
});
var callGet = defineTool({
  name: "call_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get one call via GET /v1/calls/{callId}. The id may be the Pilot Status id (call_...) OR the provider call id (Meta wacid / Evolution GO CallID). Set includeSdp: true to receive sdpOffer/sdpAnswer (needed e.g. to answer an inbound Meta call; always null on web numbers). Statuses: INITIATED, RINGING, ACCEPTED, REJECTED, COMPLETED, FAILED, MISSED. Meta Cloud API and web (Pilot Status) numbers.",
  inputSchema: {
    callId: callIdArg,
    includeSdp: zBool.optional().describe("Include sdpOffer/sdpAnswer in the DTO (omitted by default)")
  },
  handler: (client, args) => client.get(`/v1/calls/${encodeURIComponent(String(args.callId))}`, {
    query: args.includeSdp ? { includeSdp: "1" } : void 0
  })
});
var callAccept = defineTool({
  name: "call_accept",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Answer an inbound (user-initiated) WhatsApp voice call via POST /v1/calls/{callId}/accept. Meta numbers: body { sdp } \u2014 the business-side SDP ANSWER from your WebRTC client (fetch the caller's SDP offer first with call_get includeSdp: true). Web (Pilot Status) numbers: no sdp \u2014 the call is answered with server-side audio (use call_play / call_realtime_session for media). Meta Cloud API and web numbers.",
  inputSchema: {
    callId: callIdArg,
    sdp: external_exports.string().min(1).optional().describe("SDP answer (RFC 8866) from your WebRTC client \u2014 REQUIRED for Meta numbers, OMIT for web numbers")
  },
  handler: (client, args) => client.post(`/v1/calls/${encodeURIComponent(String(args.callId))}/accept`, {
    body: args.sdp ? { sdp: args.sdp } : {}
  })
});
var callReject = defineTool({
  name: "call_reject",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Decline an incoming WhatsApp voice call via POST /v1/calls/{callId}/reject (no body). Meta Cloud API and web (Pilot Status) numbers.",
  inputSchema: { callId: callIdArg },
  handler: (client, args) => client.post(`/v1/calls/${encodeURIComponent(String(args.callId))}/reject`)
});
var callTerminate = defineTool({
  name: "call_terminate",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Hang up an active WhatsApp voice call via POST /v1/calls/{callId}/terminate (no body). The call.ended webhook carries the duration when the call was answered. Meta Cloud API and web (Pilot Status) numbers.",
  inputSchema: { callId: callIdArg },
  handler: (client, args) => client.post(`/v1/calls/${encodeURIComponent(String(args.callId))}/terminate`)
});
var callPlay = defineTool({
  name: "call_play",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Play an audio file into an active WhatsApp voice call via POST /v1/calls/{callId}/play. Body: { mediaUrl, hangupAfterPlay? } \u2014 a public http(s) URL of an .mp3/.wav/.opus file; when the call is not active yet the audio is queued and starts as soon as it connects. Set hangupAfterPlay: true for notification flows \u2014 the call ends automatically when playback finishes (no client-side timer). Host the audio on fast storage (e.g. S3/CDN): the backend downloads it before handing it to the media server, so a slow host delays the start of playback. Web (Pilot Status) numbers only \u2014 Meta numbers get 400 FEATURE_NOT_SUPPORTED (their media flows via WebRTC).",
  inputSchema: {
    callId: callIdArg,
    mediaUrl: external_exports.string().min(1).describe("Public http(s) URL of the audio file to play (.mp3, .wav or .opus)"),
    hangupAfterPlay: zBool.optional().describe("End the call automatically when playback finishes (notification flows)")
  },
  handler: (client, args) => client.post(`/v1/calls/${encodeURIComponent(String(args.callId))}/play`, {
    body: {
      mediaUrl: args.mediaUrl,
      ...args.hangupAfterPlay ? { hangupAfterPlay: true } : {}
    }
  })
});
var callRealtimeSession = defineTool({
  name: "call_realtime_session",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: 'Open a short-lived full-duplex realtime media session on an active call via POST /v1/calls/{callId}/realtime-session. Body: { mode: "talk" | "listen" } \u2014 talk sends audio AND receives the peer audio; listen only receives. Returns { wsUrl, token, expiresInSeconds }: connect a WebSocket to wsUrl and exchange RAW binary PCM16 LE audio frames (plain WebSocket transport, NOT WebRTC; the token is single-use, ~2 minutes). Web (Pilot Status) numbers only \u2014 Meta numbers get 400 FEATURE_NOT_SUPPORTED.',
  inputSchema: {
    callId: callIdArg,
    mode: external_exports.enum(["talk", "listen"]).describe("talk = send mic audio and receive; listen = receive only")
  },
  handler: (client, args) => client.post(`/v1/calls/${encodeURIComponent(String(args.callId))}/realtime-session`, {
    body: { mode: args.mode }
  })
});
var callSettingsGet = defineTool({
  name: "call_settings_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Read the bound number's calling settings via GET /v1/calls/settings \u2014 the Meta `calling` object (status, call_icon_visibility, callback_permission_status, call_hours, ...). SIP credentials are never returned. Meta Cloud API numbers only (web numbers \u2192 400 FEATURE_NOT_SUPPORTED; they need no enablement step).",
  inputSchema: {},
  handler: (client) => client.get("/v1/calls/settings")
});
var callSettingsUpdate = defineTool({
  name: "call_settings_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Partially update the number's calling settings via PUT /v1/calls/settings. Fields: status (ENABLED|DISABLED), call_icon_visibility (DEFAULT|DISABLE_ALL), callback_permission_status (ENABLED|DISABLED), call_hours (object \u2014 REPLACES the stored one entirely), voicemail. Numbers with a messaging tier under 2,000/day cannot enable calling (Meta 138015). Meta Cloud API numbers only (web numbers \u2192 400 FEATURE_NOT_SUPPORTED).",
  inputSchema: {
    status: external_exports.enum(["ENABLED", "DISABLED"]).optional().describe("Enable/disable calling"),
    call_icon_visibility: external_exports.enum(["DEFAULT", "DISABLE_ALL"]).optional().describe("Call icon visibility in the user's WhatsApp"),
    callback_permission_status: external_exports.enum(["ENABLED", "DISABLED"]).optional().describe("Let users request a callback"),
    call_hours: external_exports.record(external_exports.unknown()).optional().describe("Calling-hours object (REPLACES the stored object entirely \u2014 Meta semantics)"),
    voicemail: external_exports.record(external_exports.unknown()).optional().describe("Voicemail settings object")
  },
  handler: (client, args) => client.put("/v1/calls/settings", { body: args })
});
var callEnable = defineTool({
  name: "call_enable",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: 'Turn ON WhatsApp Business Calling for the bound number \u2014 a convenience wrapper over PUT /v1/calls/settings { status: "ENABLED" }. Numbers with a messaging tier under 2,000/day cannot enable calling yet (Meta 138015) and numbers missing the calls webhook / SIP pre-requisites are also refused (Meta 138018) \u2014 resolve those first and retry. Meta Cloud API numbers only (web numbers need no enablement step \u2192 400 FEATURE_NOT_SUPPORTED). Returns the updated calling settings.',
  inputSchema: {},
  handler: (client) => client.put("/v1/calls/settings", { body: { status: "ENABLED" } })
});
var callPermissionGet = defineTool({
  name: "call_permission_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Probe whether the business may call a user via GET /v1/calls/permissions?to=<phone>. Returns { permission: { status: no_permission|temporary|permanent, expiration_time? }, actions: [...] } with per-action limits (send_call_permission_request / start_call). Required before call_initiate on Meta numbers. Meta Cloud API numbers only (web numbers need no permission and get 400 FEATURE_NOT_SUPPORTED here).",
  inputSchema: {
    to: external_exports.string().min(1).describe("User phone to probe (E.164)")
  },
  handler: (client, args) => client.get("/v1/calls/permissions", { query: { to: String(args.to) } })
});
var callPermissionRequest = defineTool({
  name: "call_permission_request",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Send the interactive call-permission request message via POST /v1/calls/permissions/request (valid inside the 24h service window). Body: { to, text? }. The user's answer arrives as the call.permission_updated webhook event. Meta limits apply (138009 \u2192 permission-request limit). Meta Cloud API numbers only (web numbers need no permission and get 400 FEATURE_NOT_SUPPORTED here).",
  inputSchema: {
    to: external_exports.string().min(1).describe("User phone (E.164)"),
    text: external_exports.string().optional().describe("Optional reason shown on the request")
  },
  handler: (client, args) => client.post("/v1/calls/permissions/request", { body: args })
});
var callTools = [
  callInitiate,
  callsList,
  callGet,
  callAccept,
  callReject,
  callTerminate,
  callPlay,
  callRealtimeSession,
  callSettingsGet,
  callSettingsUpdate,
  callEnable,
  callPermissionGet,
  callPermissionRequest
];

// ../mcp-tools/dist/tools/chatwoot.js
var channelMode = external_exports.enum(["auto", "api", "native"]).describe("Channel preference: auto (default \u2014 official numbers use the native whatsapp_cloud inbox, the rest an API mirror inbox), api (force the mirror inbox), native (force the whatsapp_cloud inbox when eligible)");
var chatwootGet = defineTool({
  name: "chatwoot_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get the Chatwoot integration status for the WhatsApp number via GET /v1/chatwoot. Returns connected, status (disconnected|pending|connected|error|disabled), enabled, inboxId, instanceUrl, accountId, hasToken, channelMode, lastError/lastErrorCode and lastSyncAt (the Chatwoot access token is never returned). Number-scoped API key required." + UTC_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/chatwoot")
});
var chatwootConnect = defineTool({
  name: "chatwoot_connect",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Connect (or reconnect with new credentials) the WhatsApp number to a Chatwoot account via POST /v1/chatwoot. Validates the credentials against the Chatwoot instance, creates the inbox and starts mirroring. Tip: dry-run the credentials with chatwoot_test first. Returns the integration status (the access token is never returned)." + UTC_NOTE,
  inputSchema: {
    instanceUrl: external_exports.string().url().describe("Base URL of the Chatwoot instance (e.g. https://app.chatwoot.com)"),
    accountId: external_exports.string().min(1).describe("Chatwoot account id (numeric string)"),
    userAccessToken: external_exports.string().min(1).describe("Chatwoot user access token (agent/admin api_access_token)"),
    channelMode: channelMode.optional()
  },
  handler: (client, args) => client.post("/v1/chatwoot", {
    body: {
      instanceUrl: args.instanceUrl,
      accountId: args.accountId,
      userAccessToken: args.userAccessToken,
      ...args.channelMode !== void 0 ? { channelMode: args.channelMode } : {}
    }
  })
});
var chatwootUpdate = defineTool({
  name: "chatwoot_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: `Update the WhatsApp number's Chatwoot integration via PATCH /v1/chatwoot (requires an existing connection). Any subset of: enabled (false pauses mirroring without disconnecting), instanceUrl/accountId/userAccessToken (rotating credentials re-runs the full connect and recreates the inbox), action="reconnect" (rebuild the inbox reusing the saved credentials), channelMode (switch inbox mode). Returns the updated status.` + UTC_NOTE,
  inputSchema: {
    enabled: zBool.optional().describe("false = pause mirroring, true = resume"),
    instanceUrl: external_exports.string().url().optional().describe("New Chatwoot instance URL"),
    accountId: external_exports.string().min(1).optional().describe("New Chatwoot account id"),
    userAccessToken: external_exports.string().min(1).optional().describe("New Chatwoot access token"),
    action: external_exports.literal("reconnect").optional().describe("reconnect = rebuild the inbox reusing the saved credentials"),
    channelMode: channelMode.optional()
  },
  handler: (client, args) => {
    const body = {};
    for (const key of [
      "enabled",
      "instanceUrl",
      "accountId",
      "userAccessToken",
      "action",
      "channelMode"
    ]) {
      if (args[key] !== void 0)
        body[key] = args[key];
    }
    return client.patch("/v1/chatwoot", { body });
  }
});
var chatwootDisconnect = defineTool({
  name: "chatwoot_disconnect",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Disconnect the WhatsApp number's Chatwoot integration via DELETE /v1/chatwoot (idempotent). Removes the integration and the native provider webhook; pass deleteInbox=true to ALSO delete the remote Chatwoot inbox. To pause without disconnecting, prefer chatwoot_update with enabled=false. Confirm with the user before calling unless they explicitly asked to disconnect." + UTC_NOTE,
  inputSchema: {
    deleteInbox: zBool.optional().describe("true = also delete the remote Chatwoot inbox (default false)")
  },
  handler: (client, args) => client.delete("/v1/chatwoot", { query: pickQuery(args, ["deleteInbox"]) })
});
var chatwootTest = defineTool({
  name: "chatwoot_test",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Dry-run Chatwoot credentials for the WhatsApp number via POST /v1/chatwoot/test WITHOUT creating an inbox or writing anything. Omit userAccessToken to reuse the saved token. Returns { ok, checks: [{ name, ok, status?, detail? }] }. Use before chatwoot_connect." + UTC_NOTE,
  inputSchema: {
    instanceUrl: external_exports.string().url().describe("Base URL of the Chatwoot instance"),
    accountId: external_exports.string().min(1).describe("Chatwoot account id"),
    userAccessToken: external_exports.string().optional().describe("Chatwoot access token; omit to reuse the saved token")
  },
  handler: (client, args) => client.post("/v1/chatwoot/test", {
    body: {
      instanceUrl: args.instanceUrl,
      accountId: args.accountId,
      ...args.userAccessToken !== void 0 ? { userAccessToken: args.userAccessToken } : {}
    }
  })
});
var chatwootHistoryReplay = defineTool({
  name: "chatwoot_history_replay",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  },
  description: "Start (or resume) a replay of this number's already-stored WhatsApp history into its connected Chatwoot inbox \u2014 POST /v1/chatwoot/history-sync. Only for Meta COEXISTENCE numbers with Chatwoot connected on the API channel. Messages are posted oldest-first with the original date/time prefixed into the body (Chatwoot does not accept backdated timestamps). Idempotent: re-running only re-posts messages that never landed. Returns the run state." + UTC_NOTE,
  inputSchema: {
    windowDays: external_exports.union([external_exports.literal(30), external_exports.literal(90)]).optional().describe("How far back to import, in days: 30 (default) or 90"),
    markRead: zBool.optional().describe("Resolve + mark-read each touched conversation when done to quell the notification burst (default true)")
  },
  handler: (client, args) => client.post("/v1/chatwoot/history-sync", {
    body: {
      ...args.windowDays !== void 0 ? { windowDays: args.windowDays } : {},
      ...args.markRead !== void 0 ? { markRead: args.markRead } : {}
    }
  })
});
var chatwootHistoryReplayGet = defineTool({
  name: "chatwoot_history_replay_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get the current Chatwoot history-replay run state for this number (status/total/done/failed/skippedMedia) \u2014 GET /v1/chatwoot/history-sync." + UTC_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/chatwoot/history-sync")
});
var chatwootHistoryReplayCancel = defineTool({
  name: "chatwoot_history_replay_cancel",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Cancel an in-flight Chatwoot history replay for this number \u2014 DELETE /v1/chatwoot/history-sync." + UTC_NOTE,
  inputSchema: {},
  handler: (client) => client.delete("/v1/chatwoot/history-sync")
});
var chatwootTools = [
  chatwootGet,
  chatwootConnect,
  chatwootUpdate,
  chatwootDisconnect,
  chatwootTest,
  chatwootHistoryReplay,
  chatwootHistoryReplayGet,
  chatwootHistoryReplayCancel
];

// ../mcp-tools/dist/tools/pricing.js
var metaPricingGet = defineTool({
  name: "meta_pricing_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get the published Meta / WhatsApp Business Platform per-message rate for a single market + currency + category, via GET /v1/meta/pricing. This is Meta's public rate card (NOT the tenant's real billing). Call with NO arguments to discover the available markets (code + name), currencies and categories. Provide `market` + `currency` + `category` together to get the flat price; add `tiers: true` to also get the volume tiers (cheaper price at higher monthly volume).",
  inputSchema: {
    market: external_exports.string().optional().describe("Market code: ISO-3166 alpha-2 country (BR, GB, IN\u2026), NAM (North America), or a region bucket (AFR, APAC, CEEU, LATAM, MDE, WEU, GLO). Omit to list markets."),
    currency: external_exports.string().optional().describe("ISO 4217 currency (USD, BRL, EUR\u2026)."),
    category: external_exports.string().optional().describe("marketing | utility | authentication | service | authentication_international."),
    tiers: zBool.optional().describe("Include the volume tiers (`volumeTiers`) in the response.")
  },
  handler: (client, args) => client.get("/v1/meta/pricing", {
    query: pickQuery(args, ["market", "currency", "category", "tiers"])
  })
});
var pricingTools = [metaPricingGet];

// ../mcp-tools/dist/tools/workspace.js
var assignableRole = external_exports.enum(["ADMIN", "AGENT", "ANALYST"]).describe("Workspace role. OWNER is deliberately absent: becoming owner is an ownership transfer, which only a human dashboard session can do");
var allowedNumberIds = external_exports.array(external_exports.string().min(1)).optional().describe("WhatsApp number ids this member may act on. EMPTY or omitted = ALL numbers of the workspace (not none). Only meaningful for AGENT/ANALYST \u2014 an ADMIN is workspace-wide by nature");
var MEMBER_WRITE_NOTE = " Two more 403s apply to every member write: `WORKSPACE_MEMBERSHIP_REQUIRED` (the user behind this token is no longer an active member of the workspace \u2014 the membership is re-read on every request, so a removed or demoted user loses access at once) and `PERMISSION_DENIED` (their workspace role does not allow this action). Neither is retryable: report it instead of trying again.";
var workspaceGet = defineTool({
  name: "workspace_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Get the workspace (account/tenant) the current credential belongs to, via GET /v1/workspace: `{ id, name, plan, seatsUsed, seatLimit }`. Every plan allows UNLIMITED members, so `seatLimit` is always `null`; `seatsUsed` is informational only \u2014 the count of ACTIVE members plus PENDING invites still inside their 7-day window \u2014 and never blocks an invite. Read-only, and works with either a tenant-scoped API key or an OAuth/MCP token. This does NOT list members (use workspace_members_list). Rename with workspace_update; timezone/language live in workspace_settings_get / workspace_settings_update. Archiving is workspace_archive and handing the workspace to another member is workspace_transfer_ownership \u2014 both OWNER-only, OAuth/MCP token only, and confirmation-gated (preview first). Creating a NEW workspace is workspaces_create, which needs an account key (ps_account_).",
  inputSchema: {},
  handler: (client) => client.get("/v1/workspace")
});
var workspaceMembersList = defineTool({
  name: "workspace_members_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the workspace's members via GET /v1/workspace/members \u2014 ACTIVE members and PENDING invites come back in the SAME list, because they are one table. Returns `{ members, seatsUsed, seatLimit }` \u2014 `seatLimit` is always `null` (unlimited members on every plan) and `seatsUsed` is the informational count of ACTIVE members plus in-date PENDING invites \u2014 each member being `{ id, email, name, role, status: PENDING|ACTIVE, allowedNumberIds, invitedAt, joinedAt, inviteExpiresAt, inviteExpired }`. `id` is the MEMBERSHIP id \u2014 it is the id that workspace_members_update / workspace_members_resend / workspace_members_remove take, not the user id. An EMPTY `allowedNumberIds` means ALL numbers, not none. `inviteExpired: true` marks a lapsed invite: the row still exists but the link no longer works and it no longer counts in `seatsUsed`. IMPORTANT: this NEVER returns the invite token or the invite URL \u2014 only a hash of the token is stored, so no read can reproduce a link; a lost link is re-issued with workspace_members_resend. Reading works with a tenant-scoped API key or an OAuth/MCP token." + UTC_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/workspace/members")
});
var workspaceMembersInvite = defineTool({
  name: "workspace_members_invite",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Invite someone to the workspace via POST /v1/workspace/members. REQUIRES an OAuth/MCP token: a classic ps_ API key is refused with 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`, because there is no user behind an API key and a key must never be a path to adding an ADMIN. This NEVER assigns OWNER \u2014 `role` is ADMIN|AGENT|ANALYST only, and an ADMIN caller can assign just AGENT|ANALYST (403 `ROLE_NOT_ASSIGNABLE`, whose body lists the `assignableRoles` you may use); making someone the owner is an ownership transfer and has no API. Returns `{ member, resent, emailSent }`; the invite expires in 7 days. There is no member limit on any plan, so an invite is never refused for lack of room. IMPORTANT about the link: `inviteUrl` comes back ONLY when you pass `sendEmail: false`. With the default (`sendEmail: true`) we e-mail the invitee and the response carries NO link, on purpose \u2014 a live invite must not land in every integration's request log. Use `sendEmail: false` when you will deliver the link through your own channel; that link is shown exactly once and is NOT re-derivable (only its hash is stored), so if you lose it the only way to get a working one is workspace_members_resend. Inviting an address that already has a pending invite rotates its token instead of creating a second row (`resent: true`). Errors: 409 `ALREADY_MEMBER`, 400 `INVALID_EMAIL`, 429 when the invite rate limit trips (per workspace, per invitee and per IP), and 403 `FEATURE_DISABLED` while invites are not enabled for the account yet \u2014 that one is a rollout switch, not a permission problem, so do not retry: tell the user to contact support." + MEMBER_WRITE_NOTE + UTC_NOTE,
  inputSchema: {
    // Deliberately LOOSE validation: the server proves the address by the
    // link ARRIVING, not by a regex, and a tight regex rejects valid
    // addresses (plus-addressing, new TLDs) without stopping a single truly
    // invalid one.
    email: external_exports.string().min(3).describe("E-mail address to invite"),
    role: assignableRole.optional().describe("Role to grant (default AGENT). OWNER is not assignable"),
    allowedNumberIds,
    sendEmail: zBool.optional().describe("Default true. false = do NOT send the invite e-mail; the response's inviteUrl is then the only copy of the link, so deliver it yourself")
  },
  handler: (client, args) => client.post("/v1/workspace/members", {
    body: {
      email: args.email,
      ...args.role !== void 0 ? { role: args.role } : {},
      ...args.allowedNumberIds !== void 0 ? { allowedNumberIds: args.allowedNumberIds } : {},
      ...args.sendEmail !== void 0 ? { sendEmail: args.sendEmail } : {}
    }
  })
});
var workspaceMembersResend = defineTool({
  name: "workspace_members_resend",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Re-issue a PENDING invite and get a FRESH invite URL, via POST /v1/workspace/members/{id}/resend. REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`). This ROTATES the token: the link sent before stops working immediately and the 7-day clock restarts \u2014 so it is also how you kill a leaked invite link. It is the ONLY way to recover a link lost after an invite with `sendEmail: false`, since only the token's hash is stored. Returns `{ member, emailSent }`, plus `inviteUrl` ONLY when you pass `sendEmail: false` \u2014 same rule as the invite: when we send the e-mail, the response carries no link. It does NOT change the invitee's role, e-mail or number access (use workspace_members_update, or invite the correct address). Errors: 409 `ALREADY_MEMBER` when the person already accepted (there is nothing pending to resend), 404 `NOT_FOUND` for an unknown membership id, 429 when resends are rate-limited (only the e-mail path is limited: 3 per invite per hour), and 403 `FEATURE_DISABLED` while invites are not enabled for the account yet (a rollout switch, not a permission problem \u2014 do not retry)." + MEMBER_WRITE_NOTE + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Membership id of the pending invite (from workspace_members_list)"),
    sendEmail: zBool.optional().describe("Default true. false = return the new inviteUrl without sending an e-mail")
  },
  handler: (client, args) => client.post(`/v1/workspace/members/${encodeURIComponent(String(args.id))}/resend`, {
    body: args.sendEmail !== void 0 ? { sendEmail: args.sendEmail } : {}
  })
});
var workspaceMembersUpdate = defineTool({
  name: "workspace_members_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Change a member's role and/or which numbers they may use, via PATCH /v1/workspace/members/{id}. REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`) whose user is the workspace OWNER \u2014 changing who commands is an owner-only action. `role` is REQUIRED and is ADMIN|AGENT|ANALYST (400 `ROLE_NOT_ASSIGNABLE` otherwise, listing the `assignableRoles` you may use): the OWNER's own row cannot be edited (409 `OWNER_IMMUTABLE`) and nobody can be promoted to OWNER here (409 `OWNER_INVITE_FORBIDDEN`) \u2014 that is an ownership transfer: workspace_transfer_ownership (OWNER's OAuth/MCP token, confirmation-gated). 404 `NOT_FOUND` when the membership id is not in this workspace. IMPORTANT: `allowedNumberIds` REPLACES the whole list, and an omitted or empty list means ALL numbers \u2014 NOT none. So a plain role change without it silently WIDENS a restricted AGENT/ANALYST to every number: call workspace_members_list first and resend the member's current ids unless you deliberately want to widen their access. The field is ignored for ADMIN. Works on PENDING invites too (the new role applies when they accept). A role change never touches billing." + MEMBER_WRITE_NOTE + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Membership id (from workspace_members_list)"),
    // Required because the route rejects a PATCH with no role (400
    // ROLE_NOT_ASSIGNABLE) — leaving it optional would only produce an
    // avoidable 400.
    role: assignableRole.describe("New role (required). ADMIN|AGENT|ANALYST \u2014 OWNER is not assignable"),
    allowedNumberIds
  },
  handler: (client, args) => client.patch(`/v1/workspace/members/${encodeURIComponent(String(args.id))}`, {
    body: {
      role: args.role,
      ...args.allowedNumberIds !== void 0 ? { allowedNumberIds: args.allowedNumberIds } : {}
    }
  })
});
var workspaceMembersSetNumbers = defineTool({
  name: "workspace_members_set_numbers",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Set WHICH WhatsApp numbers of the workspace an AGENT or ANALYST may see and act on, via PATCH /v1/workspace/members/{id}/numbers \u2014 without touching their role. REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`) whose user is ADMIN or OWNER. `allowedNumberIds` is REQUIRED and REPLACES the whole list; `[]` means ALL numbers, including numbers connected later \u2014 NOT none. To restrict, pass the exact ids to keep (call workspace_members_list for the current list and numbers_list for the ids). A member restricted to some numbers does NOT gain numbers connected later until someone adds them here. 409 `SCOPE_NOT_APPLICABLE` when the member is OWNER or ADMIN (they always see every number); 404 `NOT_FOUND` when the membership id is not in this workspace; 400 `INVALID_SCOPE` / `UNKNOWN_FIELDS` for a bad body. Prefer this over workspace_members_update when only the numbers change: that one is OWNER-only and also needs the role. Works on PENDING invites too." + MEMBER_WRITE_NOTE + UTC_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Membership id (from workspace_members_list)"),
    allowedNumberIds: external_exports.array(external_exports.string().min(1)).describe("REQUIRED. WhatsApp number ids this AGENT/ANALYST may act on. [] = ALL numbers of the workspace (not none)")
  },
  handler: (client, args) => client.patch(`/v1/workspace/members/${encodeURIComponent(String(args.id))}/numbers`, {
    body: { allowedNumberIds: args.allowedNumberIds }
  })
});
async function readMembers(client) {
  const res = await client.get("/v1/workspace/members");
  return Array.isArray(res?.members) ? res.members : [];
}
function previewRefusal(status, code2, message) {
  return new ApiError({ status, code: code2, message: `${message} Nothing was changed and no confirm_token was issued.` });
}
var describeNumbers = (ids) => !ids || ids.length === 0 ? "ALL numbers of the workspace" : ids;
var workspaceMembersRemove = defineConfirmedTool({
  name: "workspace_members_remove",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: 'Remove an ACTIVE member OR revoke a PENDING invite via DELETE /v1/workspace/members/{id} \u2014 one call for both, because they are the same row; there is no separate revoke endpoint. OWNER-only: REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`) whose user is the workspace OWNER. The preview reads GET /v1/workspace/members and shows the member\'s e-mail, name, role, status and number access, and what they lose; an unknown id is refused there (404 `NOT_FOUND`) and the OWNER\'s own row too (409 `OWNER_IMMUTABLE` \u2014 transfer ownership first with workspace_transfer_ownership). IMPORTANT: if the member created API keys that still work, the execution STOPS with 409 `MEMBER_HAS_API_KEYS` and lists them in `apiKeys` \u2014 nothing is removed and that token is spent; show the list to the user, then start again (new preview) with `apiKeyAction: "revoke"` (kill those keys) or `"keep"` (transfer them to you). The choice is never made for you on purpose: revoking by omission takes down production integrations in the middle of an offboarding. Removal also revokes the person\'s OAuth refresh tokens; the response reports `{ removed, email, apiKeysRevoked, apiKeysReassigned, oauthTokensRevoked }`. Irreversible \u2014 re-adding them needs a fresh invite.' + MEMBER_WRITE_NOTE,
  inputSchema: {
    id: external_exports.string().min(1).describe("Membership id (from workspace_members_list)"),
    apiKeyAction: external_exports.enum(["revoke", "keep"]).optional().describe("Only needed after a 409 MEMBER_HAS_API_KEYS: revoke = invalidate the keys the member created; keep = re-assign them to you and leave them working")
  },
  preview: async (client, args) => {
    const member = (await readMembers(client)).find((m) => m.id === args.id);
    if (!member) {
      throw previewRefusal(404, "NOT_FOUND", "No member or invite with this id in this workspace.");
    }
    if (member.role === "OWNER") {
      throw previewRefusal(409, "OWNER_IMMUTABLE", "The OWNER cannot be removed. Transfer ownership first (workspace_transfer_ownership).");
    }
    const pending = member.status !== "ACTIVE";
    return {
      action: pending ? "REVOKE_INVITE" : "REMOVE_MEMBER",
      member: {
        id: member.id,
        email: member.email,
        name: member.name,
        role: member.role,
        status: member.status,
        numbers: describeNumbers(member.allowedNumberIds)
      },
      loses: pending ? ["The invite link stops working; accepting it is no longer possible"] : [
        "All access to this workspace (dashboard, API and MCP), immediately",
        `The ${member.role} role and access to ${member.allowedNumberIds?.length ? "the numbers listed above" : "every number"}`,
        "Every OAuth refresh token of this person for this workspace (connected MCP clients disconnect)"
      ],
      apiKeys: args.apiKeyAction === "revoke" ? "API keys this member created will be REVOKED (integrations using them stop)" : args.apiKeyAction === "keep" ? "API keys this member created will be re-assigned to you and keep working" : "Not decided: if this member created working API keys, the execution stops with 409 MEMBER_HAS_API_KEYS (nothing removed) and you must preview again with apiKeyAction",
      reversible: false
    };
  },
  execute: (client, args) => client.delete(`/v1/workspace/members/${encodeURIComponent(String(args.id))}`, {
    query: pickQuery(args, ["apiKeyAction"])
  })
});
var OWNER_ACTION_NOTE = " OWNER-only: REQUIRES the OWNER's own OAuth/MCP token (or their account key) \u2014 a ps_ workspace or number API key is refused with 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_WORKSPACE`, any other role with 403 `PERMISSION_DENIED`. Neither is retryable: report it.";
var workspaceArchive = defineConfirmedTool({
  name: "workspace_archive",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "ARCHIVE the workspace the credential belongs to, via POST /v1/workspace/archive. This locks EVERYONE out, the caller included: the token that made the call stops resolving a membership on the next request, and every ps_ key of the workspace stops authenticating. There is NO unarchive route \u2014 undoing it takes support. `confirmName` must be the workspace name typed EXACTLY as it is (case-sensitive; surrounding spaces are trimmed); ask the user to type it. The preview reads GET /v1/workspace and GET /v1/workspace/members and shows the workspace, who loses access and whether `confirmName` matches \u2014 a mismatch is refused there (400 `CONFIRMATION_MISMATCH`) without issuing a token. Execution errors: 409 `ALREADY_ARCHIVED`, 409 `WORKSPACE_HAS_NUMBERS` (some WhatsApp number is not deleted yet \u2014 archiving does not stop their billing, so delete them first; `numbers` is the count), 400 `CONFIRMATION_MISMATCH`. Returns `{ archived: true, archivedAt }`." + OWNER_ACTION_NOTE + UTC_NOTE,
  inputSchema: {
    confirmName: external_exports.string().min(1).describe("The workspace name, typed exactly as it is (workspace_get returns it)")
  },
  preview: async (client, args) => {
    const [workspace, members] = await Promise.all([
      client.get("/v1/workspace"),
      readMembers(client)
    ]);
    const name = typeof workspace?.name === "string" ? workspace.name : "";
    const typed = typeof args.confirmName === "string" ? args.confirmName.trim() : "";
    if (!typed || typed !== name) {
      throw previewRefusal(400, "CONFIRMATION_MISMATCH", "confirmName does not match the workspace name exactly (case-sensitive). Ask the user to type the name as workspace_get returns it.");
    }
    const active = members.filter((m) => m.status === "ACTIVE");
    return {
      action: "ARCHIVE_WORKSPACE",
      workspace: { id: workspace?.id, name, plan: workspace?.plan },
      confirmNameMatches: true,
      membersLosingAccess: active.map((m) => ({ email: m.email, name: m.name, role: m.role })),
      pendingInvitesVoided: members.length - active.length,
      effects: [
        "Every member above loses access immediately \u2014 including you",
        "Every API key (ps_) of this workspace stops authenticating; integrations stop",
        "This MCP connection stops working on its next request"
      ],
      reversible: false,
      undo: "No unarchive route exists; only support can restore an archived workspace"
    };
  },
  execute: (client, args) => client.post("/v1/workspace/archive", { body: { confirmName: args.confirmName } })
});
var workspaceTransferOwnership = defineConfirmedTool({
  name: "workspace_transfer_ownership",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: 'Make another ACTIVE member the workspace OWNER, via POST /v1/workspace/transfer-ownership. The owner is who PAYS and the only one who can archive, purge numbers or transfer again. Side effects: you (the current owner) become ADMIN, and BOTH sides get their OAuth refresh tokens revoked \u2014 this MCP connection must re-consent once its access token expires. Only the NEW owner can transfer it back. `email` is the new owner\'s e-mail as workspace_members_list shows it (case-insensitive). The preview reads GET /v1/workspace/members and shows the target member and the current owner; a target that is not a member (400 `NOT_A_MEMBER`), has not accepted the invite yet (400 `TARGET_NOT_ACTIVE`) or already owns it (409 `ALREADY_OWNER`) is refused there without issuing a token. Execution may also return 409 `OWNERSHIP_CHANGED` (re-read the members and start over) or 409 `NOT_OWNER`. Returns `{ transferred: true, newOwnerId, yourNewRole: "ADMIN" }`.' + OWNER_ACTION_NOTE,
  inputSchema: {
    email: external_exports.string().min(3).describe("E-mail of the ACTIVE member who becomes the owner")
  },
  preview: async (client, args) => {
    const [workspace, members] = await Promise.all([
      client.get("/v1/workspace"),
      readMembers(client)
    ]);
    const wanted = String(args.email ?? "").trim().toLowerCase();
    const target = members.find((m) => (m.email ?? "").trim().toLowerCase() === wanted);
    if (!target) {
      throw previewRefusal(400, "NOT_A_MEMBER", "This person is not a member of the workspace.");
    }
    if (target.role === "OWNER") {
      throw previewRefusal(409, "ALREADY_OWNER", "This person is already the owner.");
    }
    if (target.status !== "ACTIVE") {
      throw previewRefusal(400, "TARGET_NOT_ACTIVE", "The new owner must have accepted the invite first.");
    }
    const owner = members.find((m) => m.role === "OWNER");
    return {
      action: "TRANSFER_OWNERSHIP",
      workspace: { id: workspace?.id, name: workspace?.name },
      newOwner: { id: target.id, email: target.email, name: target.name, currentRole: target.role },
      currentOwner: owner ? { email: owner.email, name: owner.name, newRole: "ADMIN" } : null,
      effects: [
        `${target.email} becomes OWNER: billing, archive, number purge and future transfers`,
        "You become ADMIN and lose every OWNER-only action",
        "OAuth refresh tokens of BOTH of you are revoked: this MCP connection must re-consent when its access token expires"
      ],
      reversible: "Only the new owner can transfer it back"
    };
  },
  execute: (client, args) => client.post("/v1/workspace/transfer-ownership", { body: { email: args.email } })
});
var SETTINGS_WRITE_NOTE = " Works with a tenant-scoped ps_ API key or an OAuth/MCP token whose user is ADMIN or OWNER (403 `PERMISSION_DENIED` for AGENT/ANALYST; 403 `NUMBER_SCOPE_NOT_ALLOWED` for a key bound to a single number \u2014 these are account-wide settings). An unknown body field is refused with 400 `UNKNOWN_FIELDS` naming it, never silently dropped.";
var workspaceUpdate = defineTool({
  name: "workspace_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Rename the workspace via PATCH /v1/workspace. `name` is trimmed and must be 1\u201360 characters (400 `INVALID_NAME` otherwise); it is a label, not a key \u2014 no uniqueness, no slug, and it never changes the workspace id. Returns `{ id, name }`. The name is what people see in the workspace switcher and what archiving asks to be typed back, so confirm the exact spelling with the user." + SETTINGS_WRITE_NOTE,
  inputSchema: {
    name: external_exports.string().min(1).max(60).describe("New workspace name, 1\u201360 characters (trimmed)")
  },
  handler: (client, args) => client.patch("/v1/workspace", { body: { name: args.name } })
});
var workspaceSettingsGet = defineTool({
  name: "workspace_settings_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Read the workspace's General settings via GET /v1/workspace/settings: `{ settings: { mainCurrency, mainTimezone, mainLanguage, billingMode, currencyLocked }, phoneLinePrice: { currency, price } }`. `mainTimezone` is the IANA zone the dashboard renders times in; `mainLanguage` is pt|en|es; `currencyLocked: true` means the wallet already moved money and the currency can no longer change. `phoneLinePrice` is this workspace's price for a NEW phone line, in its currency. Read-only; works with a tenant-scoped API key or any member's OAuth/MCP token (ANALYST included). To change timezone/language use workspace_settings_update.",
  inputSchema: {},
  handler: (client) => client.get("/v1/workspace/settings")
});
var workspaceSettingsUpdate = defineTool({
  name: "workspace_settings_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Change the workspace's timezone and/or language via PATCH /v1/workspace/settings \u2014 a PARTIAL update: send only what changes (at least one field, else 400 `NO_FIELDS`). `mainTimezone` must be an IANA zone such as America/Sao_Paulo (400 `INVALID_TIMEZONE`); `mainLanguage` is pt|en|es (400 `INVALID_LANGUAGE`). Returns `{ settings }` as workspace_settings_get shows it. The CURRENCY is NOT changeable here (400 `CURRENCY_NOT_HERE`: it is an OWNER billing decision, made in the dashboard, and it locks after the first wallet movement), and neither is `billingMode` (400 `BILLING_MODE_NOT_HERE`: the platform sets it)." + SETTINGS_WRITE_NOTE,
  inputSchema: {
    mainTimezone: external_exports.string().min(1).optional().describe("IANA timezone, e.g. America/Sao_Paulo, Europe/Lisbon"),
    mainLanguage: external_exports.enum(["pt", "en", "es"]).optional().describe("Workspace language")
  },
  handler: (client, args) => client.patch("/v1/workspace/settings", {
    body: {
      ...args.mainTimezone !== void 0 ? { mainTimezone: args.mainTimezone } : {},
      ...args.mainLanguage !== void 0 ? { mainLanguage: args.mainLanguage } : {}
    }
  })
});
var workspaceTools = [
  workspaceGet,
  workspaceUpdate,
  workspaceSettingsGet,
  workspaceSettingsUpdate,
  workspaceMembersList,
  workspaceMembersInvite,
  workspaceMembersResend,
  workspaceMembersUpdate,
  workspaceMembersSetNumbers,
  workspaceMembersRemove,
  workspaceArchive,
  workspaceTransferOwnership
];

// ../mcp-tools/dist/tools/phone-lines.js
var VERIFICATION_PATH = "/v1/phone-lines/verification";
var VERIFICATION_NOTE = " Tenant-scoped credential only; OWNER only (phone_lines:purchase). Returns the verification state: `status` NONE | PENDING_CONTACT | NEEDS_DOCUMENT | IN_REVIEW | APPROVED | REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW \u2014 a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).";
var DOCUMENT_RULE = "Identity document as a base64 data URI (data:<mime>;base64,...): PDF, JPG, PNG or WEBP, at most 10 MB";
var SUBMISSION_LIMIT = " Counts toward 10 submissions per hour per workspace (429 RATE_LIMITED).";
var channelSchema = external_exports.enum(["whatsapp", "email"]).describe("Contact channel, lower-case in the path (the state lists it UPPERCASE)");
function contactPath(channel, action) {
  return `${VERIFICATION_PATH}/contact/${encodeURIComponent(String(channel))}/${action}`;
}
var verificationGet = defineTool({
  name: "phone_lines_verification_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Read the workspace's account-holder verification via GET /v1/phone-lines/verification \u2014 the gate before buying a phone line. `status: NONE` means it was never started." + VERIFICATION_NOTE,
  inputSchema: {},
  handler: (client) => client.get(VERIFICATION_PATH)
});
var verificationStart = defineTool({
  name: "phone_lines_verification_start",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Start the account-holder verification via POST /v1/phone-lines/verification with the holder's data AND identity document in one call; a code is then sent to each required contact channel (confirm them with phone_lines_verification_confirm_contact). While PENDING_CONTACT a new start REPLACES the current one (old codes die); 409 VERIFICATION_WRONG_STATE on IN_REVIEW/APPROVED/NEEDS_DOCUMENT, 403 VERIFICATION_REJECTED after a rejection. A CNPJ is checked against the public registry (400 REGISTRY_NOT_FOUND / REGISTRY_INACTIVE)." + SUBMISSION_LIMIT + VERIFICATION_NOTE,
  inputSchema: {
    documentType: external_exports.enum(["CPF", "CNPJ"]).describe("CPF (person) or CNPJ (company)"),
    documentNumber: external_exports.string().min(1).describe("The CPF/CNPJ number, punctuation allowed"),
    contactEmail: external_exports.string().min(1).describe("E-mail that receives a confirmation code"),
    contactWhatsapp: external_exports.string().min(1).describe("WhatsApp with country and area code, e.g. +55 11 99999-8888"),
    document: external_exports.string().min(1).describe(DOCUMENT_RULE),
    idempotencyKey: external_exports.string().min(1).max(255).describe("REQUIRED, sent as the Idempotency-Key header: any unique string up to 255 chars (e.g. a UUID). Reuse the SAME key when retrying the same request; the same key with a different body is 409 IDEMPOTENCY_KEY_REUSED.")
  },
  handler: (client, args) => {
    const { idempotencyKey, ...body } = args;
    return client.post(VERIFICATION_PATH, {
      body,
      headers: { "Idempotency-Key": String(idempotencyKey) }
    });
  }
});
var verificationConfirmContact = defineTool({
  name: "phone_lines_verification_confirm_contact",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Confirm one contact channel with the code it received via POST /v1/phone-lines/verification/contact/{channel}/confirm. Confirming the last required channel can move the status to APPROVED or IN_REVIEW. Codes expire in 10 min (400 CONTACT_CODE_EXPIRED) and allow 5 wrong attempts (429 CONTACT_CODE_TOO_MANY_ATTEMPTS); 400 CONTACT_CODE_INVALID is also the answer for an already-confirmed code \u2014 read phone_lines_verification_get to check." + VERIFICATION_NOTE,
  inputSchema: {
    channel: channelSchema,
    code: external_exports.string().min(1).describe("The code received on that channel")
  },
  handler: (client, args) => client.post(contactPath(args.channel, "confirm"), { body: { code: args.code } })
});
var verificationResendContact = defineTool({
  name: "phone_lines_verification_resend_contact",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Send a NEW code to one contact channel via POST /v1/phone-lines/verification/contact/{channel}/send (only while PENDING_CONTACT). 60 s cooldown per channel (429 CONTACT_CODE_COOLDOWN); the new code expires in 10 min. 400 CONTACT_CODE_NOT_REQUIRED when that channel is not required." + VERIFICATION_NOTE,
  inputSchema: {
    channel: channelSchema
  },
  handler: (client, args) => client.post(contactPath(args.channel, "send"))
});
var verificationResendDocument = defineTool({
  name: "phone_lines_verification_resend_document",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true
  },
  description: "Send a new identity document via POST /v1/phone-lines/verification/document \u2014 only when `verification.document.status` is UNREADABLE or UNCLEAR, or `status` is NEEDS_DOCUMENT (409 VERIFICATION_WRONG_STATE otherwise). No Idempotency-Key." + SUBMISSION_LIMIT + VERIFICATION_NOTE,
  inputSchema: {
    document: external_exports.string().min(1).describe(DOCUMENT_RULE)
  },
  handler: (client, args) => client.post(`${VERIFICATION_PATH}/document`, { body: { document: args.document } })
});
var activationAudio = defineTool({
  name: "phone_lines_activation_audio",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Locate the call RECORDING of one phone-line activation (GET /v1/phone-lines/activations/{activationId}/audio). Returns METADATA only \u2014 { activationId, available, contentType, contentLength, fileName, url, note } \u2014 never the audio bytes: the recording speaks the activation code, a credential, so download it outside the chat with the API key. 404 ACTIVATION_NOT_FOUND for an unknown id, another workspace's, one with no recording, or a returned/canceled line. Tenant-scoped credential only; phone_lines:read.",
  inputSchema: {
    activationId: external_exports.string().min(1).describe("Activation (code request) id")
  },
  handler: async (client, args) => {
    const activationId = String(args.activationId);
    const meta = await client.getBinaryMeta(`/v1/phone-lines/activations/${encodeURIComponent(activationId)}/audio`);
    return {
      activationId,
      available: true,
      contentType: meta.contentType,
      contentLength: meta.contentLength,
      fileName: meta.fileName,
      url: meta.url,
      note: `The recording speaks the activation code: treat it as a secret. Bytes not included; download with the API key, e.g. curl -H "x-api-key: $PILOT_STATUS_API_KEY" -o recording "${meta.url}"`
    };
  }
});
var WEBHOOKS_PATH = "/v1/phone-lines/webhooks";
var WEBHOOK_NOTE = " Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER)." + UTC_NOTE;
var NOT_FOUND_NOTE = " Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id.";
var webhookIdSchema = external_exports.string().min(1).describe("Phone-line webhook id (from phone_lines_webhooks_list)");
var webhookNameSchema = external_exports.string().max(100).describe("Display name, up to 100 characters; blank = the URL's hostname");
var webhookUrlSchema = external_exports.string().min(1).describe("https URL on a public address (an internal or private destination is 400 WEBHOOK_URL_REFUSED)");
var webhookEventsSchema = external_exports.array(external_exports.string().min(1)).min(1).describe('Non-empty list of phone_line.* event names from the `events` catalogue of phone_lines_webhooks_list (e.g. ["phone_line.code_received"]), or ["*"] for every phone-line event');
function webhookPath(webhookId) {
  return `${WEBHOOKS_PATH}/${encodeURIComponent(String(webhookId))}`;
}
function presentFields2(args, keys) {
  const body = {};
  for (const key of keys) {
    if (args[key] !== void 0)
      body[key] = args[key];
  }
  return body;
}
var webhooksList2 = defineTool({
  name: "phone_lines_webhooks_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the workspace's PHONE-LINE webhooks via GET /v1/phone-lines/webhooks (oldest first) \u2014 the registry that receives phone_line.* events (purchase, activation code, renewal, suspension...), separate from the number webhooks of webhooks_list. Returns { webhooks: [{ id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt }], events: [...] } \u2014 `events` is the catalogue of subscribable event names. The signing secret is never returned." + WEBHOOK_NOTE,
  inputSchema: {},
  handler: (client) => client.get(WEBHOOKS_PATH)
});
var webhookGet2 = defineTool({
  name: "phone_lines_webhooks_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Fetch ONE phone-line webhook via GET /v1/phone-lines/webhooks/{webhookId}. Returns { webhook: { id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt } } \u2014 never the signing secret." + NOT_FOUND_NOTE + WEBHOOK_NOTE,
  inputSchema: {
    webhookId: webhookIdSchema
  },
  handler: (client, args) => client.get(webhookPath(args.webhookId))
});
var webhookCreate = defineTool({
  name: "phone_lines_webhooks_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false
  },
  description: "Create a phone-line webhook via POST /v1/phone-lines/webhooks. Returns { webhook: { id, name, url, events, active, secret, createdAt } }. \u26A0\uFE0F `secret` (starts with plwh_) signs every delivery (X-Pilot-Status-Signature) and is returned ONLY in this response: show it to the user ONCE, telling them to store it now \u2014 it can never be read again and there is no rotation (to change it, create a new webhook and delete the old one). Do not repeat it later in the conversation. Not idempotent: each call creates another webhook with another secret, so do not retry blindly. 400 INVALID_WEBHOOK for a non-https URL or an empty/unknown event list; 400 WEBHOOK_URL_REFUSED for an internal/private destination." + OAUTH_SECRET_AUDIT_NOTE + WEBHOOK_NOTE,
  inputSchema: {
    url: webhookUrlSchema,
    events: webhookEventsSchema,
    name: webhookNameSchema.optional()
  },
  handler: (client, args) => client.post(WEBHOOKS_PATH, { body: presentFields2(args, ["name", "url", "events"]) })
});
var webhookUpdate = defineTool({
  name: "phone_lines_webhooks_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Update a phone-line webhook via PATCH /v1/phone-lines/webhooks/{webhookId}. Any subset of: name, url, events (REPLACES the whole list), active (false pauses deliveries without deleting, true resumes). Omitted fields stay as they are. The signing secret never changes and is never returned. Only a URL that changes is checked again (400 WEBHOOK_URL_REFUSED), so a webhook can always be paused. Returns { webhook }." + NOT_FOUND_NOTE + WEBHOOK_NOTE,
  inputSchema: {
    webhookId: webhookIdSchema,
    name: webhookNameSchema.optional(),
    url: webhookUrlSchema.optional(),
    events: webhookEventsSchema.optional(),
    active: zBool.optional().describe("false = pause deliveries, true = resume")
  },
  handler: (client, args) => client.patch(webhookPath(args.webhookId), {
    body: presentFields2(args, ["name", "url", "events", "active"])
  })
});
var webhookDelete = defineTool({
  name: "phone_lines_webhooks_delete",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "PERMANENTLY delete a phone-line webhook via DELETE /v1/phone-lines/webhooks/{webhookId}. Irreversible: the webhook, its signing secret and its whole delivery history are removed, and its endpoint stops receiving phone_line.* events. To stop deliveries without losing it, prefer phone_lines_webhooks_update with active=false. Confirm with the user before calling unless they explicitly asked to delete. Returns { ok: true }." + NOT_FOUND_NOTE + WEBHOOK_NOTE,
  inputSchema: {
    webhookId: webhookIdSchema
  },
  handler: (client, args) => client.delete(webhookPath(args.webhookId))
});
var deliveriesList = defineTool({
  name: "phone_lines_webhooks_deliveries_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the latest deliveries of one phone-line webhook via GET /v1/phone-lines/webhooks/{webhookId}/deliveries, newest first. Returns { deliveries: [{ id, event, status (PENDING | DELIVERED | FAILED), attempts, responseStatus, lastError, createdAt, deliveredAt }] } \u2014 never the payload (read one delivery with phone_lines_webhooks_deliveries_get)." + NOT_FOUND_NOTE + WEBHOOK_NOTE,
  inputSchema: {
    webhookId: webhookIdSchema,
    limit: external_exports.number().int().min(1).max(200).optional().describe("How many deliveries, 1\u2013200 (default 50); anything else is 400 INVALID_LIMIT")
  },
  handler: (client, args) => client.get(`${webhookPath(args.webhookId)}/deliveries`, args.limit === void 0 ? {} : { query: { limit: args.limit } })
});
var deliveryGet = defineTool({
  name: "phone_lines_webhooks_deliveries_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Read ONE phone-line webhook delivery in full via GET /v1/phone-lines/webhooks/{webhookId}/deliveries/{deliveryId}: the list's fields plus the last attempt's durationMs and responseBody, and `payload` \u2014 the exact JSON string that was POSTed and signed, so it checks against the X-Pilot-Status-Signature the receiver got. \u26A0\uFE0F A phone_line.code_received payload carries the line's ACTIVATION CODE: show it only to the user who asked for this delivery. 404 WEBHOOK_DELIVERY_NOT_FOUND for an unknown id, another workspace's delivery, or a delivery of another webhook." + WEBHOOK_NOTE,
  inputSchema: {
    webhookId: webhookIdSchema,
    deliveryId: external_exports.string().min(1).describe("Delivery id (from phone_lines_webhooks_deliveries_list)")
  },
  handler: (client, args) => client.get(`${webhookPath(args.webhookId)}/deliveries/${encodeURIComponent(String(args.deliveryId))}`)
});
var phoneLineTools = [
  verificationGet,
  verificationStart,
  verificationConfirmContact,
  verificationResendContact,
  verificationResendDocument,
  activationAudio,
  webhooksList2,
  webhookGet2,
  webhookCreate,
  webhookUpdate,
  webhookDelete,
  deliveriesList,
  deliveryGet
];

// ../mcp-tools/dist/tools/workspace-webhooks.js
var WEBHOOKS_PATH2 = "/v1/workspace/webhooks";
var WEBHOOK_NOTE2 = " Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). Same registry as phone_lines_webhooks_* (the rows are visible on both)." + UTC_NOTE;
var NOT_FOUND_NOTE2 = " Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id.";
var webhookIdSchema2 = external_exports.string().min(1).describe("Workspace webhook id (from workspace_webhooks_list)");
var webhookNameSchema2 = external_exports.string().max(100).describe("Display name, up to 100 characters; blank = the URL's hostname");
var webhookUrlSchema2 = external_exports.string().min(1).describe("https URL on a public address (an internal or private destination is 400 WEBHOOK_URL_REFUSED)");
var webhookEventsSchema2 = external_exports.array(external_exports.string().min(1)).min(1).describe('Non-empty list of event names from the `events` catalogue of workspace_webhooks_list (e.g. ["wallet.topup_paid"]). "*" = every phone_line.* event ONLY; wallet.topup_paid is opt-in and must be named (e.g. ["*", "wallet.topup_paid"])');
function webhookPath2(webhookId) {
  return `${WEBHOOKS_PATH2}/${encodeURIComponent(String(webhookId))}`;
}
function presentFields3(args, keys) {
  const body = {};
  for (const key of keys) {
    if (args[key] !== void 0)
      body[key] = args[key];
  }
  return body;
}
var webhooksList3 = defineTool({
  name: "workspace_webhooks_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the workspace webhooks via GET /v1/workspace/webhooks (oldest first) \u2014 the registry that receives WORKSPACE events: phone_line.* (purchase, activation code, renewal, suspension...) and wallet.topup_paid (a wallet top-up was credited). Separate from the number webhooks of webhooks_list. Returns { webhooks: [{ id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt }], events: [...] } \u2014 `events` is the catalogue of subscribable event names. The signing secret is never returned." + WEBHOOK_NOTE2,
  inputSchema: {},
  handler: (client) => client.get(WEBHOOKS_PATH2)
});
var webhookGet3 = defineTool({
  name: "workspace_webhooks_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Fetch ONE workspace webhook via GET /v1/workspace/webhooks/{webhookId}. Returns { webhook: { id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt } } \u2014 never the signing secret." + NOT_FOUND_NOTE2 + WEBHOOK_NOTE2,
  inputSchema: {
    webhookId: webhookIdSchema2
  },
  handler: (client, args) => client.get(webhookPath2(args.webhookId))
});
var webhookCreate2 = defineTool({
  name: "workspace_webhooks_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false
  },
  description: 'Create a workspace webhook via POST /v1/workspace/webhooks. Returns { webhook: { id, name, url, events, active, secret, createdAt } }. \u26A0\uFE0F `secret` (starts with plwh_) signs every delivery (X-Pilot-Status-Signature) and is returned ONLY in this response: show it to the user ONCE, telling them to store it now \u2014 it can never be read again and there is no rotation (to change it, create a new webhook and delete the old one). Do not repeat it later in the conversation. Not idempotent: each call creates another webhook with another secret, so do not retry blindly. "*" subscribes to every phone_line.* event only \u2014 to receive wallet.topup_paid, name it. 400 INVALID_WEBHOOK for a non-https URL or an empty/unknown event list; 400 WEBHOOK_URL_REFUSED for an internal/private destination.' + OAUTH_SECRET_AUDIT_NOTE + WEBHOOK_NOTE2,
  inputSchema: {
    url: webhookUrlSchema2,
    events: webhookEventsSchema2,
    name: webhookNameSchema2.optional()
  },
  handler: (client, args) => client.post(WEBHOOKS_PATH2, { body: presentFields3(args, ["name", "url", "events"]) })
});
var webhookUpdate2 = defineTool({
  name: "workspace_webhooks_update",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Update a workspace webhook via PATCH /v1/workspace/webhooks/{webhookId}. Any subset of: name, url, events (REPLACES the whole list; validated against the workspace event set), active (false pauses deliveries without deleting, true resumes). Omitted fields stay as they are. The signing secret never changes and is never returned. Only a URL that changes is checked again (400 WEBHOOK_URL_REFUSED), so a webhook can always be paused. Returns { webhook }." + NOT_FOUND_NOTE2 + WEBHOOK_NOTE2,
  inputSchema: {
    webhookId: webhookIdSchema2,
    name: webhookNameSchema2.optional(),
    url: webhookUrlSchema2.optional(),
    events: webhookEventsSchema2.optional(),
    active: zBool.optional().describe("false = pause deliveries, true = resume")
  },
  handler: (client, args) => client.patch(webhookPath2(args.webhookId), {
    body: presentFields3(args, ["name", "url", "events", "active"])
  })
});
var webhookDelete2 = defineTool({
  name: "workspace_webhooks_delete",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "PERMANENTLY delete a workspace webhook via DELETE /v1/workspace/webhooks/{webhookId}. Irreversible: the webhook, its signing secret and its whole delivery history are removed, and its endpoint stops receiving events \u2014 it is also gone from phone_lines_webhooks_list. To stop deliveries without losing it, prefer workspace_webhooks_update with active=false. Confirm with the user before calling unless they explicitly asked to delete. Returns { ok: true }." + NOT_FOUND_NOTE2 + WEBHOOK_NOTE2,
  inputSchema: {
    webhookId: webhookIdSchema2
  },
  handler: (client, args) => client.delete(webhookPath2(args.webhookId))
});
var deliveriesList2 = defineTool({
  name: "workspace_webhooks_deliveries_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List the latest deliveries of one workspace webhook via GET /v1/workspace/webhooks/{webhookId}/deliveries, newest first. Returns { deliveries: [{ id, event, status (PENDING | DELIVERED | FAILED), attempts, responseStatus, lastError, createdAt, deliveredAt }] } \u2014 never the payload (read one delivery with workspace_webhooks_deliveries_get)." + NOT_FOUND_NOTE2 + WEBHOOK_NOTE2,
  inputSchema: {
    webhookId: webhookIdSchema2,
    limit: external_exports.number().int().min(1).max(200).optional().describe("How many deliveries, 1\u2013200 (default 50); anything else is 400 INVALID_LIMIT")
  },
  handler: (client, args) => client.get(`${webhookPath2(args.webhookId)}/deliveries`, args.limit === void 0 ? {} : { query: { limit: args.limit } })
});
var deliveryGet2 = defineTool({
  name: "workspace_webhooks_deliveries_get",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Read ONE workspace webhook delivery in full via GET /v1/workspace/webhooks/{webhookId}/deliveries/{deliveryId}: the list's fields plus the last attempt's durationMs and responseBody, and `payload` \u2014 the exact JSON string that was POSTed and signed, so it checks against the X-Pilot-Status-Signature the receiver got. \u26A0\uFE0F A phone_line.code_received payload carries the line's ACTIVATION CODE: show it only to the user who asked for this delivery. 404 WEBHOOK_DELIVERY_NOT_FOUND for an unknown id, another workspace's delivery, or a delivery of another webhook." + WEBHOOK_NOTE2,
  inputSchema: {
    webhookId: webhookIdSchema2,
    deliveryId: external_exports.string().min(1).describe("Delivery id (from workspace_webhooks_deliveries_list)")
  },
  handler: (client, args) => client.get(`${webhookPath2(args.webhookId)}/deliveries/${encodeURIComponent(String(args.deliveryId))}`)
});
var workspaceWebhookTools = [
  webhooksList3,
  webhookGet3,
  webhookCreate2,
  webhookUpdate2,
  webhookDelete2,
  deliveriesList2,
  deliveryGet2
];

// ../mcp-tools/dist/tools/workspaces.js
var ACCOUNT_NOTE = " ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED \u2014 tell the user to create an account key in Profile \u2192 API instead of retrying." + UTC_NOTE;
var SECRET_NOTE = " \u26A0\uFE0F The raw `key` is returned ONLY in this response: show it to the user ONCE, telling them to store it now \u2014 it is a live credential for the whole workspace. Never repeat it later in the conversation nor write it into a log.";
var workspaceIdSchema = external_exports.string().min(1).describe("Workspace id (from workspaces_list)");
function keysPath(workspaceId) {
  return `/v1/workspaces/${encodeURIComponent(String(workspaceId))}/api-keys`;
}
function sharedCardPath(workspaceId) {
  return `/v1/workspaces/${encodeURIComponent(String(workspaceId))}/shared-card`;
}
var SHARED_CARD_SHAPE = "sharedCard: { linked: boolean, sourceWorkspaceId: string | null }";
var SHARED_CARD_SOURCE_ERRORS = "409 SHARED_CARD_NOT_CONFIGURED when no reserve card source is configured for the user (platform staff set it; tell the user to ask support); 409 SOURCE_ARCHIVED when the configured source workspace is archived; 409 NO_SHARED_OWNER when the user is no longer an ACTIVE OWNER of the source workspace.";
var workspacesList = defineTool({
  name: "workspaces_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: `List the workspaces the account key's user is an ACTIVE member of, via GET /v1/workspaces. Returns { data: [{ id, name, role (OWNER | ADMIN | AGENT | ANALYST), plan, createdAt, ${SHARED_CARD_SHAPE} }] }, oldest membership first; archived workspaces are left out. \`sharedCard.linked\` says whether the workspace's renewals can fall back to the reseller's reserve card (\`sourceWorkspaceId\` is the workspace that holds that card). Use an \`id\` from here as the workspaceId of the other workspaces_* tools.` + ACCOUNT_NOTE,
  inputSchema: {},
  handler: (client) => client.get("/v1/workspaces")
});
var workspacesCreate = defineTool({
  name: "workspaces_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false
  },
  description: `Create a workspace owned by the account key's user via POST /v1/workspaces, and mint its first (PRIMARY) workspace key. Returns { id, name, plan (FREE, or PAY_AS_YOU_GO for a reseller account), createdAt, role: 'OWNER', apiKey: { id, name, key, prefix, last4, isPrimary: true, createdAt } | null, ${SHARED_CARD_SHAPE} }. \`shareCard: true\` links the new workspace to the user's reserve card source, so its renewals fall back to the reseller's card; omitted or false, the workspace is NOT shared (link it later with workspaces_shared_card_link). \`apiKey\` is null only when the workspace was created but minting failed \u2014 then mint one with workspaces_api_keys_create; do NOT call this again, that would create a second workspace. Not idempotent: each call creates another workspace, so confirm with the user first. 400 NAME_REQUIRED / NAME_TOO_LONG (maxLength); 409 WORKSPACE_LIMIT_REACHED (\`limit\`) when the user already owns as many workspaces as allowed; 400 INVALID_SHARE_CARD when shareCard is not a boolean. With shareCard: true, also ` + SHARED_CARD_SOURCE_ERRORS + " On every 409 NO workspace is created, so fixing the cause and calling again is safe." + SECRET_NOTE + ACCOUNT_NOTE,
  inputSchema: {
    name: external_exports.string().min(1).max(60).describe("Workspace name, 1\u201360 characters"),
    shareCard: zBool.optional().describe("Link the new workspace to the user's reserve card source (default false: not shared)")
  },
  handler: (client, args) => client.post("/v1/workspaces", {
    body: {
      name: args.name,
      // Sent only when the caller chose: absent and false mean the same on the wire.
      ...args.shareCard !== void 0 ? { shareCard: args.shareCard } : {}
    }
  })
});
var SHARED_CARD_RESULT = `Returns { workspaceId, ${SHARED_CARD_SHAPE}, changed: boolean }. Idempotent: when nothing changes, \`changed\` is false and no billing event is recorded. Needs the user's live role OWNER in {workspaceId}; otherwise 403 WORKSPACE_MEMBERSHIP_REQUIRED (not a member, unknown or archived workspace) or a role denial.`;
var workspaceSharedCardLink = defineTool({
  name: "workspaces_shared_card_link",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Link a workspace to the user's reserve card source via PUT /v1/workspaces/{workspaceId}/shared-card, so its renewals fall back to the reseller's card when the workspace has no card of its own. On change it records the billing event SHARED_CARD_LINKED on the workspace. " + SHARED_CARD_RESULT + " 400 SELF_SOURCE when {workspaceId} IS the source workspace; " + SHARED_CARD_SOURCE_ERRORS + " Confirm with the user before calling: the reseller's card will pay this workspace's renewals." + ACCOUNT_NOTE,
  inputSchema: {
    workspaceId: workspaceIdSchema
  },
  handler: (client, args) => client.put(sharedCardPath(args.workspaceId), { body: {} })
});
var workspaceSharedCardUnlink = defineTool({
  name: "workspaces_shared_card_unlink",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Unlink a workspace from the reserve card via DELETE /v1/workspaces/{workspaceId}/shared-card, so the reseller's card stops paying its renewals (e.g. a customer who stopped paying the reseller). From then on only the workspace's own card is charged. On change it records the billing event SHARED_CARD_UNLINKED on the workspace. " + SHARED_CARD_RESULT + " 409 NO_SHARED_OWNER when the workspace is linked to a source the user is not an ACTIVE OWNER of. Confirm with the user before calling." + ACCOUNT_NOTE,
  inputSchema: {
    workspaceId: workspaceIdSchema
  },
  handler: (client, args) => client.delete(sharedCardPath(args.workspaceId))
});
var workspaceKeysList = defineTool({
  name: "workspaces_api_keys_list",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "List one workspace's tenant-scoped keys, MASKED, via GET /v1/workspaces/{workspaceId}/api-keys. Returns { data: [{ id, name, prefix, last4, isPrimary, createdAt, lastUsedAt }] } \u2014 never the key itself. Needs the user's live role ADMIN or OWNER there (apikeys:read); otherwise 403 WORKSPACE_MEMBERSHIP_REQUIRED (not a member, unknown or archived workspace) or PERMISSION_DENIED." + ACCOUNT_NOTE,
  inputSchema: {
    workspaceId: workspaceIdSchema
  },
  handler: (client, args) => client.get(keysPath(args.workspaceId))
});
var workspaceKeysCreate = defineTool({
  name: "workspaces_api_keys_create",
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false
  },
  description: "Mint a NAMED workspace key (ps_workspace_\u2026, never the primary) via POST /v1/workspaces/{workspaceId}/api-keys. Returns { apiKey: { id, name, key, prefix, last4, isPrimary: false, createdAt } }. Needs the user's live role ADMIN or OWNER there (apikeys:rotate). Removing the user from the workspace revokes the keys they minted. 400 NAME_REQUIRED / NAME_TOO_LONG; 409 WORKSPACE_KEY_LIMIT_REACHED (`limit`); 403 WORKSPACE_MEMBERSHIP_REQUIRED." + SECRET_NOTE + ACCOUNT_NOTE,
  inputSchema: {
    workspaceId: workspaceIdSchema,
    name: external_exports.string().min(1).max(60).describe("Key name, 1\u201360 characters")
  },
  handler: (client, args) => client.post(keysPath(args.workspaceId), { body: { name: args.name } })
});
var workspaceKeysRevoke = defineTool({
  name: "workspaces_api_keys_revoke",
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false
  },
  description: "Revoke one NAMED workspace key via DELETE /v1/workspaces/{workspaceId}/api-keys/{keyId}. Effective on the key's next request: every integration using it stops working. Confirm with the user before calling. Returns { id, revokedAt }. 409 PRIMARY_KEY_NOT_REVOCABLE for the primary key (the in-app AI agent authenticates with it; it can only be rotated, with POST /v1/api-keys/regenerate); 404 API_KEY_NOT_FOUND for an id that is not a live workspace key of this workspace (number keys are managed on /v1/api-keys). Needs ADMIN or OWNER there (apikeys:rotate)." + ACCOUNT_NOTE,
  inputSchema: {
    workspaceId: workspaceIdSchema,
    keyId: external_exports.string().min(1).describe("Key id (from workspaces_api_keys_list)")
  },
  handler: (client, args) => client.delete(`${keysPath(args.workspaceId)}/${encodeURIComponent(String(args.keyId))}`)
});
var workspacesTools = [
  workspacesList,
  workspacesCreate,
  workspaceKeysList,
  workspaceKeysCreate,
  workspaceKeysRevoke,
  workspaceSharedCardLink,
  workspaceSharedCardUnlink
];

// ../mcp-tools/dist/generated/docs-index.js
var DOCS_INDEX_FALLBACK = [
  {
    "title": "Pilot Status: WhatsApp Infrastructure Without the Headache",
    "url": "https://docs.pilotstatus.com.br/introduction",
    "description": "Managed WhatsApp infrastructure for developers. Official and unofficial connections, REST API, managed proxy, webhooks, and a complete dashboard included.",
    "section": "Get Started",
    "lang": "en",
    "pairKey": "/introduction"
  },
  {
    "title": "Pilot Status Quickstart: Send Your First WhatsApp Message",
    "url": "https://docs.pilotstatus.com.br/quickstart",
    "description": "Create your Pilot Status account, connect a WhatsApp number, and send your first message via the REST API. No server or proxy setup required.",
    "section": "Get Started",
    "lang": "en",
    "pairKey": "/quickstart"
  },
  {
    "title": "Add and Connect WhatsApp Numbers in Pilot Status Dashboard",
    "url": "https://docs.pilotstatus.com.br/connecting-numbers",
    "description": "Add official or unofficial WhatsApp numbers to Pilot Status. Supports Meta Cloud API, Coexistence mode, and non-official connections with managed proxy.",
    "section": "Get Started",
    "lang": "en",
    "pairKey": "/connecting-numbers"
  },
  {
    "title": "Official vs Unofficial WhatsApp API: Which to Use",
    "url": "https://docs.pilotstatus.com.br/concepts/official-vs-unofficial",
    "description": "Understand the difference between Official and Unofficial WhatsApp connections in Pilot Status, including tradeoffs, features, and how to choose the right one.",
    "section": "Core Concepts",
    "lang": "en",
    "pairKey": "/concepts/official-vs-unofficial"
  },
  {
    "title": "WhatsApp Numbers and Multi-Tenant Architecture in Pilot Status",
    "url": "https://docs.pilotstatus.com.br/concepts/numbers-and-tenants",
    "description": "Manage multiple WhatsApp numbers and build multi-tenant SaaS with Pilot Status. Each number is isolated with its own API, webhooks, and message history.",
    "section": "Core Concepts",
    "lang": "en",
    "pairKey": "/concepts/numbers-and-tenants"
  },
  {
    "title": "Workspaces in Pilot Status \u2014 Shared Accounts for Teams",
    "url": "https://docs.pilotstatus.com.br/concepts/workspaces",
    "description": "A workspace is the account your team shares: its numbers, its conversations, its bill. Learn how one person can belong to several workspaces and switch between them.",
    "section": "Core Concepts",
    "lang": "en",
    "pairKey": "/concepts/workspaces"
  },
  {
    "title": "Roles and Permissions in Pilot Status",
    "url": "https://docs.pilotstatus.com.br/concepts/roles-and-permissions",
    "description": "Owner, Admin, Agent and Analyst \u2014 what each role can do in a Pilot Status workspace, and why the Analyst deliberately cannot read conversations.",
    "section": "Core Concepts",
    "lang": "en",
    "pairKey": "/concepts/roles-and-permissions"
  },
  {
    "title": "Real-Time Webhooks: Message Events from Pilot Status",
    "url": "https://docs.pilotstatus.com.br/concepts/webhooks",
    "description": "Pilot Status sends webhooks to your URL within milliseconds of message events. Learn the event types, payload structure, and how to verify and handle them.",
    "section": "Core Concepts",
    "lang": "en",
    "pairKey": "/concepts/webhooks"
  },
  {
    "title": "Reusable Message Templates and Variables in Pilot Status",
    "url": "https://docs.pilotstatus.com.br/concepts/templates",
    "description": "Create reusable message templates with dynamic variables in Pilot Status. Official API requires Meta approval; unofficial API supports free-form templates.",
    "section": "Core Concepts",
    "lang": "en",
    "pairKey": "/concepts/templates"
  },
  {
    "title": "WhatsApp Flows: Interactive Forms Inside the Chat",
    "url": "https://docs.pilotstatus.com.br/concepts/flows",
    "description": "Build and publish WhatsApp Flows in Pilot Status \u2014 forms that open inside the chat. Includes data_exchange, where Pilot Status handles Meta's encryption and forwards plain JSON to your webhook.",
    "section": "Core Concepts",
    "lang": "en",
    "pairKey": "/concepts/flows"
  },
  {
    "title": "Send WhatsApp Messages via API | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/guides/send-messages",
    "description": "How to send template, free-form text, and media WhatsApp messages with POST /v1/messages/send using x-api-key authentication.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/send-messages"
  },
  {
    "title": "Chatbots With Buttons and Lists \u2014 No Template Needed",
    "url": "https://docs.pilotstatus.com.br/guides/interactive-messages",
    "description": "Reply to customers with interactive buttons and single-select lists through POST /v1/messages/send. They are service (free-form) messages: no template, no Meta approval \u2014 on official numbers they only need the 24-hour window your bot already has.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/interactive-messages"
  },
  {
    "title": "Receive WhatsApp Messages and Delivery Events via Webhooks",
    "url": "https://docs.pilotstatus.com.br/guides/receive-messages",
    "description": "Set up a webhook endpoint to receive inbound WhatsApp messages and delivery events from Pilot Status in real time, with Node.js and Python examples.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/receive-messages"
  },
  {
    "title": "Send a WhatsApp Flow Without a Template",
    "url": "https://docs.pilotstatus.com.br/guides/send-flow-dynamic",
    "description": "Pick the Flow at send time instead of baking it into an approved template. Requires the 24-hour window \u2014 and Meta answers 200 and silently discards the message when it is closed, which is why we refuse instead.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/send-flow-dynamic"
  },
  {
    "title": "Receive WhatsApp Flow Responses on Your Webhook",
    "url": "https://docs.pilotstatus.com.br/guides/flow-responses",
    "description": "A submitted Flow arrives as interactive.nfm_reply and the chat bubble only says Sent. The answers travel on the flow.response_received webhook event \u2014 which you have to subscribe to.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/flow-responses"
  },
  {
    "title": "Flows That Answer With Live Data",
    "url": "https://docs.pilotstatus.com.br/guides/flow-live-data",
    "description": "Set up a Flow whose screens are decided by your own system while the customer is filling the form \u2014 what you need, in what order, what can go wrong, and what the customer sees when it does.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/flow-live-data"
  },
  {
    "title": "Connect Your API to a WhatsApp Flow (data_exchange)",
    "url": "https://docs.pilotstatus.com.br/guides/flow-data-exchange",
    "description": "Serve a Flow's screens from your own backend. Pilot Status is the encrypted endpoint Meta calls, and forwards plain signed JSON to your API \u2014 the exact request and response contract.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/flow-data-exchange"
  },
  {
    "title": "Send Images, Videos, and Files via the WhatsApp API",
    "url": "https://docs.pilotstatus.com.br/guides/media-messages",
    "description": "Send images, audio, video, documents over WhatsApp using POST /v1/messages/send with media + mediaType. Supports public URLs and base64 (per provider).",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/media-messages"
  },
  {
    "title": "Build AI-Powered WhatsApp Agents with Pilot Status",
    "url": "https://docs.pilotstatus.com.br/guides/ai-agents",
    "description": "Connect LLMs and AI workflows to WhatsApp using Pilot Status webhooks, MCP server, and REST API. Build chatbots that respond in real time, 24/7.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/ai-agents"
  },
  {
    "title": "Migrate to Pilot Status Without Rewriting Your Code",
    "url": "https://docs.pilotstatus.com.br/guides/migration",
    "description": "Switch to Pilot Status from Evolution API (Evolution GO or Evolution V2) by changing a single base URL. No code changes required with the API Layer.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/migration"
  },
  {
    "title": "Meta Embedded Signup in your app | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/guides/embedded-signup",
    "description": "Connect your customer's official WhatsApp Cloud API number by embedding Pilot Status's hosted Connect button in an iframe \u2014 no Facebook SDK, no Meta app of your own, and no config to serve.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/embedded-signup"
  },
  {
    "title": "WhatsApp Signup for Lovable, Replit, Bolt, v0 and Cursor | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/guides/embedded-signup-ai-builders",
    "description": "Add a working WhatsApp signup button to an app built on Lovable, Replit, Bolt, v0 or Cursor by embedding Pilot Status's hosted button \u2014 no Facebook SDK, no Meta app of your own \u2014 with four copy-paste prompts for backend, iframe, connect:paired and webhooks.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/embedded-signup-ai-builders"
  },
  {
    "title": "Phone lines in your app via the API | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/guides/phone-lines-api",
    "description": "Offer phone lines inside your own product: your backend searches numbers by area code, buys with an Idempotency-Key, opens the WhatsApp activation-code window, downloads the call recording and registers the line webhook through the API \u2014 all with a single tenant ps_ key.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/phone-lines-api"
  },
  {
    "title": "Phone lines for Lovable, Replit, Bolt, v0 and Cursor | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/guides/phone-lines-api-ai-builders",
    "description": "Offer phone lines in an app built on Lovable, Replit, Bolt, v0 or Cursor: four copy-paste prompts for the backend that holds the ps_ key, the purchase screen with an Idempotency-Key, the WhatsApp activation code and the signed phone-line webhook.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/phone-lines-api-ai-builders"
  },
  {
    "title": "Connect unofficial WhatsApp numbers from your app | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/guides/unofficial-numbers",
    "description": "Let your own users pair their WhatsApp number by QR code from inside your SaaS or CRM \u2014 create the number, render the QR in your UI, detect the connection, and send and receive on it through the public API.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/unofficial-numbers"
  },
  {
    "title": "Phone Lines: Buy One and Use It on WhatsApp",
    "url": "https://docs.pilotstatus.com.br/guides/phone-lines",
    "description": "Rent a Brazilian landline number from the dashboard, verify the account holder, pick the area code, pay from the wallet or card, and see on screen the 6-digit code WhatsApp sends by phone call.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/phone-lines"
  },
  {
    "title": "Make and Receive WhatsApp Voice Calls",
    "url": "https://docs.pilotstatus.com.br/guides/voice-calls",
    "description": "Place business-initiated calls, answer user calls, request call permissions, and use the built-in dashboard softphone with WhatsApp Business Calling.",
    "section": "Guides",
    "lang": "en",
    "pairKey": "/guides/voice-calls"
  },
  {
    "title": "MCP Server",
    "url": "https://docs.pilotstatus.com.br/integrations/mcp-server",
    "description": "Connect AI agents to WhatsApp via the hosted Pilot Status MCP server: OAuth or x-api-key auth, 121 tools over the public /v1 API, per-number grants.",
    "section": "Integrations",
    "lang": "en",
    "pairKey": "/integrations/mcp-server"
  },
  {
    "title": "MCP Code Mode",
    "url": "https://docs.pilotstatus.com.br/integrations/mcp-code-mode",
    "description": "The /code endpoint of the hosted Pilot Status MCP server: 2 tools instead of 121, a TypeScript script that calls the API in a sandbox with no network, limits per run and the run report.",
    "section": "Integrations",
    "lang": "en",
    "pairKey": "/integrations/mcp-code-mode"
  },
  {
    "title": "SDKs & n8n",
    "url": "https://docs.pilotstatus.com.br/integrations/sdks",
    "description": "Official Pilot Status SDKs for Node.js/TypeScript and Python, plus the native n8n community node with a Trigger node for webhooks.",
    "section": "Integrations",
    "lang": "en",
    "pairKey": "/integrations/sdks"
  },
  {
    "title": "Chatwoot",
    "url": "https://docs.pilotstatus.com.br/integrations/chatwoot",
    "description": "Connect any WhatsApp number to Chatwoot with three credentials \u2014 Pilot Status auto-creates the inbox and webhook and keeps conversations in bidirectional sync.",
    "section": "Integrations",
    "lang": "en",
    "pairKey": "/integrations/chatwoot"
  },
  {
    "title": "Embed the Chat Inbox",
    "url": "https://docs.pilotstatus.com.br/integrations/embed-chat",
    "description": "Embed the white-label WhatsApp inbox in your own SaaS via iframe and the @pilot-status/embed SDK, with short-lived scoped session tokens.",
    "section": "Integrations",
    "lang": "en",
    "pairKey": "/integrations/embed-chat"
  },
  {
    "title": "Embed the Connect Page",
    "url": "https://docs.pilotstatus.com.br/integrations/embed-connect",
    "description": "Embed the white-label number-pairing flow (QR code or Meta Embedded Signup) in your SaaS using remote-pairing tokens and the embed SDK.",
    "section": "Integrations",
    "lang": "en",
    "pairKey": "/integrations/embed-connect"
  },
  {
    "title": "Chatwoot Voice Calls",
    "url": "https://docs.pilotstatus.com.br/integrations/chatwoot-voice",
    "description": "Route Chatwoot's native WhatsApp voice channel through Pilot Status: agents answer and place calls in Chatwoot while your Meta token stays with Pilot Status.",
    "section": "Integrations",
    "lang": "en",
    "pairKey": "/integrations/chatwoot-voice"
  },
  {
    "title": "Pilot Status Dashboard: Manage Numbers and Messages",
    "url": "https://docs.pilotstatus.com.br/dashboard/overview",
    "description": "The Pilot Status dashboard lets you connect numbers, manage templates, configure webhooks, view logs, and chat live with contacts \u2014 all in one place.",
    "section": "Dashboard",
    "lang": "en",
    "pairKey": "/dashboard/overview"
  },
  {
    "title": "Live Chat: Respond to WhatsApp from Your Dashboard",
    "url": "https://docs.pilotstatus.com.br/dashboard/live-chat",
    "description": "Use the Pilot Status Live Chat panel to read and reply to WhatsApp conversations from any browser in real time, without switching to your phone.",
    "section": "Dashboard",
    "lang": "en",
    "pairKey": "/dashboard/live-chat"
  },
  {
    "title": "Message Logs and Analytics \u2014 Pilot Status Dashboard",
    "url": "https://docs.pilotstatus.com.br/dashboard/logs-analytics",
    "description": "View auditable message history, delivery status, and real-time analytics for all your WhatsApp numbers in the Pilot Status dashboard.",
    "section": "Dashboard",
    "lang": "en",
    "pairKey": "/dashboard/logs-analytics"
  },
  {
    "title": "Managing Workspace Members in Pilot Status",
    "url": "https://docs.pilotstatus.com.br/dashboard/members",
    "description": "Invite teammates, resend or revoke invitations, change roles, and understand what happens to a member's API keys when they leave.",
    "section": "Dashboard",
    "lang": "en",
    "pairKey": "/dashboard/members"
  },
  {
    "title": "Phone Lines in the Dashboard",
    "url": "https://docs.pilotstatus.com.br/dashboard/phone-lines",
    "description": "The Phone lines screens of the dashboard: the lines list, each line's page with its activation code, the three-step purchase, the line webhooks, and the parts of Plans that show what the lines charge.",
    "section": "Dashboard",
    "lang": "en",
    "pairKey": "/dashboard/phone-lines"
  },
  {
    "title": "Data Retention & PII Modes",
    "url": "https://docs.pilotstatus.com.br/trust/data-retention",
    "description": "Control how long Pilot Status stores message content per number: STORE_INDEFINITE, STORE_X_DAYS, or RELAY_ONLY \u2014 webhooks and Chatwoot keep working regardless.",
    "section": "Trust & Data",
    "lang": "en",
    "pairKey": "/trust/data-retention"
  },
  {
    "title": "WhatsApp Blocks & Bans",
    "url": "https://docs.pilotstatus.com.br/trust/whatsapp-blocks",
    "description": "Reduce the risk of WhatsApp blocks and bans: watch spam-report rates, warm up numbers, collect opt-in, honor opt-out, and vary message patterns.",
    "section": "Trust & Data",
    "lang": "en",
    "pairKey": "/trust/whatsapp-blocks"
  },
  {
    "title": "Best Practices & FAQ",
    "url": "https://docs.pilotstatus.com.br/trust/best-practices",
    "description": "Operational best practices for the Pilot Status API \u2014 error handling, retries, webhook usage, key security \u2014 plus quick answers to common errors.",
    "section": "Trust & Data",
    "lang": "en",
    "pairKey": "/trust/best-practices"
  },
  {
    "title": "Using AI/LLMs with Pilot Status",
    "url": "https://docs.pilotstatus.com.br/trust/llms",
    "description": "Point any AI tool at llms.txt for the canonical machine-readable reference, or connect agents directly through the hosted MCP server.",
    "section": "Trust & Data",
    "lang": "en",
    "pairKey": "/trust/llms"
  },
  {
    "title": "Reliability & Anti-Block Engineering",
    "url": "https://docs.pilotstatus.com.br/trust/reliability",
    "description": "How Pilot Status reduces the risk of WhatsApp blocks: dedicated residential connections, human-like pacing, AI rewriting, delivery confirmation, health alerts \u2014 and what you should do on your side.",
    "section": "Trust & Data",
    "lang": "en",
    "pairKey": "/trust/reliability"
  },
  {
    "title": "Pilot Status Plans: Pricing and Feature Comparison",
    "url": "https://docs.pilotstatus.com.br/plans",
    "description": "Compare Pilot Status plans \u2014 Free, B\xE1sico, Premium, and Enterprise. Choose the right number of WhatsApp connections and features for your product.",
    "section": "Plans & Support",
    "lang": "en",
    "pairKey": "/plans"
  },
  {
    "title": "Phone Line Pricing and Billing",
    "url": "https://docs.pilotstatus.com.br/phone-lines-pricing",
    "description": "How much a phone line costs, when each line is charged, the wallet-then-card order, what happens when a renewal fails \u2014 payment due, suspended, returned \u2014 and where to see the charges under Plans \u2192 Finance.",
    "section": "Plans & Support",
    "lang": "en",
    "pairKey": "/phone-lines-pricing"
  },
  {
    "title": "Reselling: how billing works and what your system must track",
    "url": "https://docs.pilotstatus.com.br/reseller-billing",
    "description": "For anyone reselling WhatsApp connections and phone lines: when Pilot Status charges each number and each line, what happens when a payment fails, and what your system must record to bill your own customers without paying for the ones who already left.",
    "section": "Plans & Support",
    "lang": "en",
    "pairKey": "/reseller-billing"
  },
  {
    "title": "Pilot Status FAQ: Setup, Plans, and API Integration",
    "url": "https://docs.pilotstatus.com.br/faq",
    "description": "Answers to common questions about Pilot Status: setup, official vs unofficial API, migration, plans, security, webhooks, and AI integration.",
    "section": "Plans & Support",
    "lang": "en",
    "pairKey": "/faq"
  },
  {
    "title": "Changelog",
    "url": "https://docs.pilotstatus.com.br/changelog",
    "description": "Product updates and API changes for the Pilot Status platform.",
    "section": "Changelog",
    "lang": "en",
    "pairKey": "/changelog"
  },
  {
    "title": "Pilot Status API Overview",
    "url": "https://docs.pilotstatus.com.br/api/overview",
    "description": "Base URL, x-api-key authentication, key scopes, and common HTTP errors for the Pilot Status WhatsApp API.",
    "section": "Overview",
    "lang": "en",
    "pairKey": "/api/overview"
  },
  {
    "title": "API Authentication with x-api-key | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/api/authentication",
    "description": "Authenticate with the x-api-key header, ps_ key prefix, number-scoped vs tenant-scoped keys, and key rotation.",
    "section": "Overview",
    "lang": "en",
    "pairKey": "/api/authentication"
  },
  {
    "title": "Workspace API \u2014 Members, Roles and Invitations",
    "url": "https://docs.pilotstatus.com.br/api/workspace",
    "description": "Read your workspace, list members, invite, resend, change roles, choose which numbers a member sees and remove \u2014 over /v1/workspace. Includes why writes require OAuth and never a classic API key.",
    "section": "Overview",
    "lang": "en",
    "pairKey": "/api/workspace"
  },
  {
    "title": "Flows API Reference",
    "url": "https://docs.pilotstatus.com.br/api/flows",
    "description": "REST endpoints to create, edit, publish, clone and deprecate WhatsApp Flows, read form responses, and configure the data_exchange endpoint key.",
    "section": "Overview",
    "lang": "en",
    "pairKey": "/api/flows"
  },
  {
    "title": "POST /v1/messages/send \u2014 Send a WhatsApp Message",
    "url": "https://docs.pilotstatus.com.br/api/messages/send",
    "description": "Send template, free-form text, or direct media WhatsApp messages through a single endpoint.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/send"
  },
  {
    "title": "GET /v1/messages/{messageId} \u2014 Message Status",
    "url": "https://docs.pilotstatus.com.br/api/messages/status",
    "description": "Query the current delivery status of a sent WhatsApp message.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/status"
  },
  {
    "title": "GET /v1/messages \u2014 List Message Logs",
    "url": "https://docs.pilotstatus.com.br/api/messages/list",
    "description": "List and filter the message logs (sent and received) of the API key's WhatsApp number.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/list"
  },
  {
    "title": "DELETE /v1/messages/cancel \u2014 Cancel Scheduled Sends",
    "url": "https://docs.pilotstatus.com.br/api/messages/cancel",
    "description": "Cancel scheduling for messages still queued for a future send.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/cancel"
  },
  {
    "title": "POST /v1/messages/{id}/resend \u2014 Resend a Failed Message",
    "url": "https://docs.pilotstatus.com.br/api/messages/resend",
    "description": "Send the stored request of a failed or canceled message again, as a new message.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/resend"
  },
  {
    "title": "Log Error Codes",
    "url": "https://docs.pilotstatus.com.br/api/messages/log-error-codes",
    "description": "Every errorCode value a failed message can carry, on the public message endpoints and in Logs.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/log-error-codes"
  },
  {
    "title": "WhatsApp Groups API",
    "url": "https://docs.pilotstatus.com.br/api/groups",
    "description": "Send to, list, create, and manage WhatsApp groups, including participants, invites, and pinned messages.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/groups"
  },
  {
    "title": "WhatsApp Channels (Newsletters) API",
    "url": "https://docs.pilotstatus.com.br/api/newsletters",
    "description": "List WhatsApp channels (newsletters) tied to the connected number.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/newsletters"
  },
  {
    "title": "Send a Text Message \u2014 POST /v1/messages/send",
    "url": "https://docs.pilotstatus.com.br/api/messages/send-text",
    "description": "Send a free-form WhatsApp text message using the text mode of POST /v1/messages/send with x-api-key authentication.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/send-text"
  },
  {
    "title": "Send a Media Message \u2014 POST /v1/messages/send",
    "url": "https://docs.pilotstatus.com.br/api/messages/send-media",
    "description": "Send an image, video, document, or audio WhatsApp message using the direct media mode of POST /v1/messages/send with x-api-key authentication.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/send-media"
  },
  {
    "title": "Send Interactive Buttons \u2014 POST /v1/messages/send",
    "url": "https://docs.pilotstatus.com.br/api/messages/send-interactive",
    "description": "Add reply, URL, call, and copy buttons, single-select lists and carousels to sends with POST /v1/messages/send, and receive taps as normal inbound webhooks.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/send-interactive"
  },
  {
    "title": "POST /v1/messages/read \u2014 Mark Messages as Read",
    "url": "https://docs.pilotstatus.com.br/api/messages/read",
    "description": "Send a WhatsApp read receipt (blue ticks) for a contact's last inbound message, without sending a message.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/read"
  },
  {
    "title": "POST /v1/messages/typing \u2014 Typing / Recording Indicator",
    "url": "https://docs.pilotstatus.com.br/api/messages/typing",
    "description": "Show a live 'typing' or 'recording' indicator to a contact, without sending a message.",
    "section": "Messaging",
    "lang": "en",
    "pairKey": "/api/messages/typing"
  },
  {
    "title": "Templates API \u2014 Create, Update, Delete",
    "url": "https://docs.pilotstatus.com.br/api/templates",
    "description": "Manage WhatsApp message templates programmatically: POST/PUT/DELETE /v1/templates, required examples, header media, buttons, and Meta approval/rejection errors.",
    "section": "Templates",
    "lang": "en",
    "pairKey": "/api/templates"
  },
  {
    "title": "GET /v1/numbers \u2014 List & Detail",
    "url": "https://docs.pilotstatus.com.br/api/numbers/list",
    "description": "GET /v1/numbers \u2014 Returns all WhatsApp numbers connected to your Pilot Status project, including their status, type, and unique identifiers.",
    "section": "Numbers",
    "lang": "en",
    "pairKey": "/api/numbers/list"
  },
  {
    "title": "GET /v1/numbers/{id}/status \u2014 Connection Status",
    "url": "https://docs.pilotstatus.com.br/api/numbers/status",
    "description": "GET /v1/numbers/{id}/status \u2014 Check the live connection status of a specific WhatsApp number in your Pilot Status project at any moment.",
    "section": "Numbers",
    "lang": "en",
    "pairKey": "/api/numbers/status"
  },
  {
    "title": "POST /v1/numbers \u2014 Create a Number",
    "url": "https://docs.pilotstatus.com.br/api/numbers/create",
    "description": "Create a WhatsApp number via the API \u2014 QR code / pairing code for unofficial numbers, provider META flows, regenerate QR, and delete.",
    "section": "Numbers",
    "lang": "en",
    "pairKey": "/api/numbers/create"
  },
  {
    "title": "POST /v1/numbers/remote-pairing \u2014 Hosted Pairing Link",
    "url": "https://docs.pilotstatus.com.br/api/numbers/remote-pairing",
    "description": "Generate a hosted pairing link your end customer opens to connect their WhatsApp number \u2014 with white-label branding and Meta Embedded Signup.",
    "section": "Numbers",
    "lang": "en",
    "pairKey": "/api/numbers/remote-pairing"
  },
  {
    "title": "POST /v1/numbers/{id}/logout \u2014 Logout WhatsApp Instance",
    "url": "https://docs.pilotstatus.com.br/api/numbers/logout",
    "description": "POST /v1/numbers/{id}/logout \u2014 Disconnect a WhatsApp instance without removing it from the database.",
    "section": "Numbers",
    "lang": "en",
    "pairKey": "/api/numbers/logout"
  },
  {
    "title": "POST /v1/numbers/{id}/pay \u2014 Pay a number's extra-number charge",
    "url": "https://docs.pilotstatus.com.br/api/numbers/pay",
    "description": "POST /v1/numbers/{id}/pay \u2014 Pay the pending extra-number charge of one number and resume sending from it.",
    "section": "Numbers",
    "lang": "en",
    "pairKey": "/api/numbers/pay"
  },
  {
    "title": "PATCH /v1/numbers/{id} \u2014 Number settings",
    "url": "https://docs.pilotstatus.com.br/api/numbers/settings",
    "description": "PATCH /v1/numbers/{id} \u2014 retention policy, history behaviour, read receipt on send and the Evolution GO advanced settings of one number.",
    "section": "Numbers",
    "lang": "en",
    "pairKey": "/api/numbers/settings"
  },
  {
    "title": "Phone Lines API \u2014 Overview",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/overview",
    "description": "Rent Brazilian landline numbers to activate WhatsApp Business accounts: key scope, permissions, holder verification, pricing, the line lifecycle, the activation-code flow, idempotency and every error code of /v1/phone-lines, phone-line webhooks included.",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/overview"
  },
  {
    "title": "/v1/phone-lines/verification \u2014 Account Holder Verification",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/verification",
    "description": "Verify the account holder (CNPJ or CPF, the document that shows it and the contact codes) through the API before the first phone line purchase: submit, confirm the codes, read the decision.",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/verification"
  },
  {
    "title": "GET /v1/phone-lines/available \u2014 Search Numbers",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/available",
    "description": "Search the Brazilian landline numbers you can buy right now in an area code (DDD). Each result is exactly what POST /v1/phone-lines takes.",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/available"
  },
  {
    "title": "POST /v1/phone-lines \u2014 Buy Phone Lines",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/purchase",
    "description": "Buy 1 to 10 Brazilian landline numbers in one request. Each number is charged and acquired on its own; the Idempotency-Key header is required so a retry never buys twice.",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/purchase"
  },
  {
    "title": "GET /v1/phone-lines \u2014 List & Detail",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/list",
    "description": "List the phone lines of your workspace, or fetch one line: status, price, current period, cancellation and the timestamps of every lifecycle step.",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/list"
  },
  {
    "title": "DELETE /v1/phone-lines/{id} \u2014 Cancel a Line",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/cancel",
    "description": "Cancel a phone line. A paid line stays usable until the end of its period and is not refunded; an unpaid line is returned to the carrier immediately, with no guarantee it can be bought back, and its code history is deleted.",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/cancel"
  },
  {
    "title": "POST /v1/phone-lines/{id}/activations \u2014 Activation Codes",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/activation-codes",
    "description": "Get the WhatsApp verification code of a phone line: open a 5-minute capture window, ask WhatsApp to call the line, poll the request until the transcribed code arrives \u2014 or cancel the wait to ask again \u2014 and download the call recording.",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/activation-codes"
  },
  {
    "title": "Phone Line Webhook Events \u2014 Reference",
    "url": "https://docs.pilotstatus.com.br/api/phone-lines/webhooks",
    "description": "The webhooks of the Phone Lines product \u2014 registered in the dashboard or through the API (/v1/phone-lines/webhooks) \u2014 and their events: purchase, activation call and code, renewal, payment failure, suspension, return, cancellation and verification \u2014 with payloads, headers, signature verification and\u2026",
    "section": "Phone Lines",
    "lang": "en",
    "pairKey": "/api/phone-lines/webhooks"
  },
  {
    "title": "GET /v1/conversations \u2014 List Conversations",
    "url": "https://docs.pilotstatus.com.br/api/conversations",
    "description": "List conversations for the connected number, ordered by the most recent message activity.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/conversations"
  },
  {
    "title": "GET /v1/messages/unread \u2014 Unread Messages",
    "url": "https://docs.pilotstatus.com.br/api/messages/unread",
    "description": "Retrieve all inbound messages that have not been read yet for the connected number.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/messages/unread"
  },
  {
    "title": "GET /v1/messages/group \u2014 Group Messages",
    "url": "https://docs.pilotstatus.com.br/api/messages/group-messages",
    "description": "Retrieve messages from GROUP conversations for the connected number.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/messages/group-messages"
  },
  {
    "title": "GET /v1/messages/history \u2014 Message History",
    "url": "https://docs.pilotstatus.com.br/api/messages/history",
    "description": "Retrieve the full stored message history (direct and group conversations) for the connected number.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/messages/history"
  },
  {
    "title": "GET /v1/referrals \u2014 Click-to-WhatsApp attribution",
    "url": "https://docs.pilotstatus.com.br/api/referrals",
    "description": "Find which ad or post each conversation came from, and group your WhatsApp traffic by ad.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/referrals"
  },
  {
    "title": "GET /v1/leads \u2014 Meta Lead Ads leads",
    "url": "https://docs.pilotstatus.com.br/api/leads",
    "description": "Read the leads your Facebook and Instagram Instant Forms captured, with their form, ad and consent answer.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/leads"
  },
  {
    "title": "Ads API \u2014 Meta ad accounts and the per-ad summary",
    "url": "https://docs.pilotstatus.com.br/api/ads",
    "description": "Connect the Meta ad accounts that name your Click-to-WhatsApp ads, and read conversations, messages and Lead Ads leads per ad over /v1/ads.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/ads"
  },
  {
    "title": "Lead Ads Pages API \u2014 Facebook Pages and Instant Forms",
    "url": "https://docs.pilotstatus.com.br/api/lead-pages",
    "description": "Link Facebook Pages for Meta Lead Ads capture, move or unlink them, resync their leads and configure each Instant Form's consent and automatic WhatsApp message over /v1/lead-pages.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/lead-pages"
  },
  {
    "title": "GET /v1/media/{mediaId} \u2014 Download Inbound Media",
    "url": "https://docs.pilotstatus.com.br/api/media-download",
    "description": "Download inbound media received via Meta Cloud API as base64.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/media-download"
  },
  {
    "title": "GET /v1/analytics/dashboard \u2014 Analytics",
    "url": "https://docs.pilotstatus.com.br/api/analytics",
    "description": "Retrieve dashboard KPIs and daily message series, scoped to the API key's number.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/analytics"
  },
  {
    "title": "Check if a Number Is on WhatsApp",
    "url": "https://docs.pilotstatus.com.br/api/check-number",
    "description": "Check whether phone numbers are registered on WhatsApp using the connected number's session.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/check-number"
  },
  {
    "title": "Labels",
    "url": "https://docs.pilotstatus.com.br/api/labels",
    "description": "Tag contacts and groups with tenant-scoped labels, via the dashboard or the send API.",
    "section": "Conversations & Data",
    "lang": "en",
    "pairKey": "/api/labels"
  },
  {
    "title": "Pilot Status Webhook Events \u2014 Complete Reference",
    "url": "https://docs.pilotstatus.com.br/api/webhooks/events",
    "description": "Reference for all Pilot Status webhook events: message received, sent, delivered, read, failed, and number connection events with payload schemas.",
    "section": "Webhooks",
    "lang": "en",
    "pairKey": "/api/webhooks/events"
  },
  {
    "title": "Configure Webhooks in Pilot Status \u2014 API and Dashboard",
    "url": "https://docs.pilotstatus.com.br/api/webhooks/configure",
    "description": "Register and manage webhook URLs via the Pilot Status API or dashboard. Subscribe to specific events or receive all events on a single endpoint.",
    "section": "Webhooks",
    "lang": "en",
    "pairKey": "/api/webhooks/configure"
  },
  {
    "title": "WhatsApp Business Calling \u2014 Overview",
    "url": "https://docs.pilotstatus.com.br/api/calls/overview",
    "description": "Receive and make WhatsApp voice calls through the Pilot Status API \u2014 signaling-only SDP relay, browser softphone, and Meta-side billing.",
    "section": "Voice Calls",
    "lang": "en",
    "pairKey": "/api/calls/overview"
  },
  {
    "title": "Calls API Reference",
    "url": "https://docs.pilotstatus.com.br/api/calls/endpoints",
    "description": "All /v1/calls endpoints \u2014 start, answer, reject and terminate calls, calling settings, and call permissions.",
    "section": "Voice Calls",
    "lang": "en",
    "pairKey": "/api/calls/endpoints"
  },
  {
    "title": "API Layer: Migrate to Pilot Status Without Code Changes",
    "url": "https://docs.pilotstatus.com.br/api/layer/overview",
    "description": "The Pilot Status API Layer accepts Evolution API-compatible requests. Switch providers by changing only your base URL \u2014 no code rewriting needed.",
    "section": "API Layer",
    "lang": "en",
    "pairKey": "/api/layer/overview"
  },
  {
    "title": "Evolution GO Compatibility Layer \u2014 API Reference",
    "url": "https://docs.pilotstatus.com.br/api/layer/evolution-go",
    "description": "Use the Pilot Status Evolution GO API Layer to run Evolution GO-compatible requests. Replace your base URL with the Pilot Status layer endpoint to migrate.",
    "section": "API Layer",
    "lang": "en",
    "pairKey": "/api/layer/evolution-go"
  },
  {
    "title": "Evolution V2 Compatibility Layer \u2014 API Reference",
    "url": "https://docs.pilotstatus.com.br/api/layer/evolution-v2",
    "description": "Migrate from Evolution API V2 to Pilot Status by pointing your base URL at the Evolution V2 layer. No code changes to request bodies or handlers required.",
    "section": "API Layer",
    "lang": "en",
    "pairKey": "/api/layer/evolution-v2"
  },
  {
    "title": "Meta Cloud API Layer \u2014 API Reference",
    "url": "https://docs.pilotstatus.com.br/api/layer/meta",
    "description": "Call the WhatsApp Cloud API (Graph API) through the Pilot Status Meta layer. Point your base URL at the layer and keep your existing Graph API requests \u2014 Pilot swaps your ps_ key for the number's real Meta system token.",
    "section": "API Layer",
    "lang": "en",
    "pairKey": "/api/layer/meta"
  },
  {
    "title": "API Keys \u2014 List, Regenerate, Rotate",
    "url": "https://docs.pilotstatus.com.br/api/api-keys",
    "description": "List per-number API keys, regenerate a number's key, and rotate your own key via /v1/api-keys.",
    "section": "Account & Billing",
    "lang": "en",
    "pairKey": "/api/api-keys"
  },
  {
    "title": "Extra Numbers & On Demand",
    "url": "https://docs.pilotstatus.com.br/api/extra-numbers",
    "description": "Buy extra WhatsApp numbers via /v1/subscription/extra-numbers \u2014 prorated first charge, Free \u2192 On Demand conversion, and payment from the prepaid wallet or a saved card.",
    "section": "Account & Billing",
    "lang": "en",
    "pairKey": "/api/extra-numbers"
  },
  {
    "title": "GET /v1/meta/pricing \u2014 Message Rate",
    "url": "https://docs.pilotstatus.com.br/api/pricing",
    "description": "Published Meta / WhatsApp per-message rate by market, currency and category.",
    "section": "Account & Billing",
    "lang": "en",
    "pairKey": "/api/pricing"
  },
  {
    "title": "Connect Page Branding (White-label)",
    "url": "https://docs.pilotstatus.com.br/api/branding",
    "description": "Brand the public connect page per tenant \u2014 logo, colors, titles, white-label toggle \u2014 via dashboard, GET/PUT /v1/branding, per-link overrides, or URL params.",
    "section": "Branding & Embedding",
    "lang": "en",
    "pairKey": "/api/branding"
  },
  {
    "title": "POST /v1/embed/sessions \u2014 Embed Tokens",
    "url": "https://docs.pilotstatus.com.br/api/embed-sessions",
    "description": "Mint short-lived embed tokens server-to-server to embed the white-label Chat and Connect microfrontends into your own SaaS.",
    "section": "Branding & Embedding",
    "lang": "en",
    "pairKey": "/api/embed-sessions"
  },
  {
    "title": "Pilot Status: Infraestrutura de WhatsApp Sem Dor de Cabe\xE7a",
    "url": "https://docs.pilotstatus.com.br/pt-BR/introduction",
    "description": "Infraestrutura de WhatsApp gerenciada para desenvolvedores. Conex\xF5es oficiais e n\xE3o oficiais, API REST, proxy gerenciado, webhooks e um painel completo inclu\xEDdos.",
    "section": "Primeiros Passos",
    "lang": "pt",
    "pairKey": "/introduction"
  },
  {
    "title": "In\xEDcio R\xE1pido do Pilot Status: Envie Sua Primeira Mensagem no WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/quickstart",
    "description": "Crie sua conta no Pilot Status, conecte um n\xFAmero de WhatsApp e envie sua primeira mensagem pela API REST. Sem necessidade de configurar servidor ou proxy.",
    "section": "Primeiros Passos",
    "lang": "pt",
    "pairKey": "/quickstart"
  },
  {
    "title": "Adicionar e Conectar N\xFAmeros de WhatsApp no Painel do Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/connecting-numbers",
    "description": "Adicione n\xFAmeros de WhatsApp oficiais ou n\xE3o oficiais ao Pilot Status. Suporta Meta Cloud API, modo de Coexist\xEAncia e conex\xF5es n\xE3o oficiais com proxy gerenciado.",
    "section": "Primeiros Passos",
    "lang": "pt",
    "pairKey": "/connecting-numbers"
  },
  {
    "title": "API Oficial vs N\xE3o Oficial do WhatsApp: Qual Usar",
    "url": "https://docs.pilotstatus.com.br/pt-BR/concepts/official-vs-unofficial",
    "description": "Entenda a diferen\xE7a entre as conex\xF5es Oficial e N\xE3o Oficial do WhatsApp no Pilot Status, incluindo vantagens, desvantagens, recursos e como escolher a certa.",
    "section": "Conceitos",
    "lang": "pt",
    "pairKey": "/concepts/official-vs-unofficial"
  },
  {
    "title": "N\xFAmeros de WhatsApp e Arquitetura Multi-Tenant no Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/concepts/numbers-and-tenants",
    "description": "Gerencie m\xFAltiplos n\xFAmeros de WhatsApp e construa um SaaS multi-tenant com o Pilot Status. Cada n\xFAmero \xE9 isolado, com sua pr\xF3pria API, webhooks e hist\xF3rico de mensagens.",
    "section": "Conceitos",
    "lang": "pt",
    "pairKey": "/concepts/numbers-and-tenants"
  },
  {
    "title": "Workspaces no Pilot Status \u2014 a conta que o time compartilha",
    "url": "https://docs.pilotstatus.com.br/pt-BR/concepts/workspaces",
    "description": "Um workspace \xE9 a conta que seu time compartilha: os n\xFAmeros dela, as conversas, a fatura. Entenda como uma pessoa pode estar em v\xE1rios workspaces e alternar entre eles.",
    "section": "Conceitos",
    "lang": "pt",
    "pairKey": "/concepts/workspaces"
  },
  {
    "title": "Pap\xE9is e permiss\xF5es no Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/concepts/roles-and-permissions",
    "description": "Propriet\xE1rio, Administrador, Atendente e Analista \u2014 o que cada papel pode fazer num workspace, e por que o Analista de prop\xF3sito n\xE3o l\xEA conversas.",
    "section": "Conceitos",
    "lang": "pt",
    "pairKey": "/concepts/roles-and-permissions"
  },
  {
    "title": "Webhooks em Tempo Real: Eventos de Mensagens do Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/concepts/webhooks",
    "description": "O Pilot Status envia webhooks para a sua URL em milissegundos ap\xF3s eventos de mensagens. Conhe\xE7a os tipos de evento, a estrutura do payload e como verific\xE1-los e trat\xE1-los.",
    "section": "Conceitos",
    "lang": "pt",
    "pairKey": "/concepts/webhooks"
  },
  {
    "title": "Modelos de Mensagem Reutiliz\xE1veis e Vari\xE1veis no Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/concepts/templates",
    "description": "Crie modelos de mensagem reutiliz\xE1veis com vari\xE1veis din\xE2micas no Pilot Status. A API oficial exige aprova\xE7\xE3o da Meta; a API n\xE3o oficial suporta modelos de formato livre.",
    "section": "Conceitos",
    "lang": "pt",
    "pairKey": "/concepts/templates"
  },
  {
    "title": "WhatsApp Flows: formul\xE1rios dentro da conversa",
    "url": "https://docs.pilotstatus.com.br/pt-BR/concepts/flows",
    "description": "Crie e publique WhatsApp Flows no Pilot Status \u2014 formul\xE1rios que abrem dentro do chat. Inclui data_exchange, em que o Pilot Status cuida da criptografia da Meta e repassa JSON puro ao seu webhook.",
    "section": "Conceitos",
    "lang": "pt",
    "pairKey": "/concepts/flows"
  },
  {
    "title": "Enviar mensagens de WhatsApp via API | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/send-messages",
    "description": "Como enviar mensagens de WhatsApp com template, texto livre e m\xEDdia usando POST /v1/messages/send com autentica\xE7\xE3o x-api-key.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/send-messages"
  },
  {
    "title": "Chatbots com bot\xF5es e listas \u2014 sem template",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/interactive-messages",
    "description": "Responda clientes com bot\xF5es interativos e listas de sele\xE7\xE3o \xFAnica pelo POST /v1/messages/send. S\xE3o mensagens de servi\xE7o (texto livre): sem template e sem aprova\xE7\xE3o da Meta \u2014 em n\xFAmeros oficiais s\xF3 precisam da janela de 24 horas que o seu rob\xF4 j\xE1 tem.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/interactive-messages"
  },
  {
    "title": "Receba mensagens do WhatsApp e eventos de entrega via webhooks",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/receive-messages",
    "description": "Configure um endpoint de webhook para receber mensagens recebidas do WhatsApp e eventos de entrega do Pilot Status em tempo real, com exemplos em Node.js e Python.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/receive-messages"
  },
  {
    "title": "Enviar um Flow do WhatsApp sem template",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/send-flow-dynamic",
    "description": "Escolha o Flow na hora do envio, em vez de o fixar num template aprovado. Exige a janela de 24 horas \u2014 e com ela fechada a Meta responde 200 e descarta a mensagem em sil\xEAncio, por isso recusamos antes.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/send-flow-dynamic"
  },
  {
    "title": "Receba as respostas de um Flow do WhatsApp no seu webhook",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/flow-responses",
    "description": "Um Flow enviado chega como interactive.nfm_reply e a bolha do chat s\xF3 diz Enviado. As respostas viajam no evento de webhook flow.response_received \u2014 que precisa ser assinado.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/flow-responses"
  },
  {
    "title": "Flows que respondem com dados ao vivo",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/flow-live-data",
    "description": "Configure um Flow cujas telas s\xE3o decididas por um sistema seu enquanto o cliente preenche o formul\xE1rio \u2014 o que \xE9 preciso, em que ordem, o que pode dar errado e o que o cliente v\xEA quando d\xE1.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/flow-live-data"
  },
  {
    "title": "Conecte a sua API a um Flow do WhatsApp (data_exchange)",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/flow-data-exchange",
    "description": "Sirva as telas de um Flow a partir do seu pr\xF3prio backend. O Pilot Status \xE9 o endpoint criptografado que a Meta chama e encaminha JSON puro e assinado para a sua API \u2014 o contrato exato de requisi\xE7\xE3o e resposta.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/flow-data-exchange"
  },
  {
    "title": "Envie Imagens, V\xEDdeos e Arquivos pela API do WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/media-messages",
    "description": "Envie imagens, \xE1udio, v\xEDdeo e documentos pelo WhatsApp usando POST /v1/messages/send com media + mediaType. Suporta URLs p\xFAblicas e base64 (conforme o provedor).",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/media-messages"
  },
  {
    "title": "Crie Agentes de WhatsApp com IA usando a Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/ai-agents",
    "description": "Conecte LLMs e fluxos de trabalho de IA ao WhatsApp usando webhooks, servidor MCP e API REST da Pilot Status. Crie chatbots que respondem em tempo real, 24 horas por dia, 7 dias por semana.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/ai-agents"
  },
  {
    "title": "Migre para o Pilot Status Sem Reescrever Seu C\xF3digo",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/migration",
    "description": "Mude para o Pilot Status a partir da Evolution API (Evolution GO ou Evolution V2) alterando uma \xFAnica base URL. Nenhuma mudan\xE7a de c\xF3digo \xE9 necess\xE1ria com a API Layer.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/migration"
  },
  {
    "title": "Meta Embedded Signup no seu app com bot\xE3o hospedado | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/embedded-signup",
    "description": "Conecte o n\xFAmero WhatsApp oficial (Cloud API) do seu cliente embutindo a p\xE1gina de conex\xE3o hospedada da Pilot Status num iframe (mode=button) \u2014 o bot\xE3o Continuar com o Facebook e o popup j\xE1 vivem l\xE1 dentro. Sem SDK do Facebook, sem app Meta pr\xF3prio, uma \xFAnica chave ps_ de tenant.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/embedded-signup"
  },
  {
    "title": "Cadastro de WhatsApp no Lovable, Replit, Bolt, v0 e Cursor | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/embedded-signup-ai-builders",
    "description": "Coloque um bot\xE3o Continuar com o Facebook num app feito no Lovable, Replit, Bolt, v0 ou Cursor incorporando o bot\xE3o hospedado da Pilot Status \u2014 sem carregar o SDK do Facebook e sem app Meta pr\xF3prio. Quatro prompts prontos para backend, iframe, connect:paired e webhooks.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/embedded-signup-ai-builders"
  },
  {
    "title": "Linhas telef\xF4nicas no seu app pela API | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/phone-lines-api",
    "description": "Ofere\xE7a linhas telef\xF4nicas dentro do seu produto: o seu backend busca n\xFAmeros por DDD, compra com Idempotency-Key, abre a janela do c\xF3digo de ativa\xE7\xE3o do WhatsApp, baixa a grava\xE7\xE3o e cadastra o webhook das linhas pela API \u2014 tudo com uma \xFAnica chave ps_ de tenant.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/phone-lines-api"
  },
  {
    "title": "Linhas telef\xF4nicas no Lovable, Replit, Bolt, v0 e Cursor | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/phone-lines-api-ai-builders",
    "description": "Ofere\xE7a linhas telef\xF4nicas num app feito no Lovable, Replit, Bolt, v0 ou Cursor: quatro prompts prontos para o backend que guarda a chave ps_, a tela de compra com Idempotency-Key, o c\xF3digo de ativa\xE7\xE3o do WhatsApp e o webhook assinado das linhas.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/phone-lines-api-ai-builders"
  },
  {
    "title": "Conecte n\xFAmeros WhatsApp n\xE3o-oficiais pelo seu app | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/unofficial-numbers",
    "description": "Crie, pareie por QR Code e passe a enviar mensagens por um n\xFAmero WhatsApp n\xE3o-oficial inteiramente pela API p\xFAblica: POST /v1/numbers devolve o primeiro QR, /connect renova, /status e o webhook number.connected avisam quando conectou.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/unofficial-numbers"
  },
  {
    "title": "Linhas telef\xF4nicas: comprar e usar no WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/phone-lines",
    "description": "Alugue um n\xFAmero fixo brasileiro pelo painel, verifique o titular, escolha o DDD, pague pela carteira ou pelo cart\xE3o e veja na tela o c\xF3digo de 6 d\xEDgitos que o WhatsApp manda por liga\xE7\xE3o.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/phone-lines"
  },
  {
    "title": "Fazer e Receber Chamadas de Voz no WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/guides/voice-calls",
    "description": "Fa\xE7a chamadas iniciadas pela empresa, atenda chamadas do usu\xE1rio, solicite permiss\xF5es de chamada e use o softphone integrado do painel com o WhatsApp Business Calling.",
    "section": "Guias",
    "lang": "pt",
    "pairKey": "/guides/voice-calls"
  },
  {
    "title": "Servidor MCP",
    "url": "https://docs.pilotstatus.com.br/pt-BR/integrations/mcp-server",
    "description": "Conecte agentes de IA ao WhatsApp atrav\xE9s do servidor MCP hospedado da Pilot Status: autentica\xE7\xE3o OAuth ou x-api-key, 121 ferramentas sobre a API p\xFAblica /v1, concess\xF5es por n\xFAmero.",
    "section": "Integra\xE7\xF5es",
    "lang": "pt",
    "pairKey": "/integrations/mcp-server"
  },
  {
    "title": "Modo de c\xF3digo do MCP",
    "url": "https://docs.pilotstatus.com.br/pt-BR/integrations/mcp-code-mode",
    "description": "O endpoint /code do servidor MCP hospedado da Pilot Status: 2 ferramentas em vez de 121, um script TypeScript que chama a API num sandbox sem rede, limites por execu\xE7\xE3o e o relat\xF3rio da execu\xE7\xE3o.",
    "section": "Integra\xE7\xF5es",
    "lang": "pt",
    "pairKey": "/integrations/mcp-code-mode"
  },
  {
    "title": "SDKs e n8n",
    "url": "https://docs.pilotstatus.com.br/pt-BR/integrations/sdks",
    "description": "SDKs oficiais do Pilot Status para Node.js/TypeScript e Python, al\xE9m do node nativo da comunidade n8n com um node Trigger para webhooks.",
    "section": "Integra\xE7\xF5es",
    "lang": "pt",
    "pairKey": "/integrations/sdks"
  },
  {
    "title": "Chatwoot",
    "url": "https://docs.pilotstatus.com.br/pt-BR/integrations/chatwoot",
    "description": "Conecte qualquer n\xFAmero de WhatsApp ao Chatwoot com tr\xEAs credenciais \u2014 o Pilot Status cria automaticamente a inbox e o webhook e mant\xE9m as conversas em sincronia bidirecional.",
    "section": "Integra\xE7\xF5es",
    "lang": "pt",
    "pairKey": "/integrations/chatwoot"
  },
  {
    "title": "Incorpore a Caixa de Entrada do Chat",
    "url": "https://docs.pilotstatus.com.br/pt-BR/integrations/embed-chat",
    "description": "Incorpore a caixa de entrada white-label do WhatsApp no seu pr\xF3prio SaaS via iframe e o SDK @pilot-status/embed, com tokens de sess\xE3o escopados e de curta dura\xE7\xE3o.",
    "section": "Integra\xE7\xF5es",
    "lang": "pt",
    "pairKey": "/integrations/embed-chat"
  },
  {
    "title": "Incorpore a P\xE1gina de Conex\xE3o",
    "url": "https://docs.pilotstatus.com.br/pt-BR/integrations/embed-connect",
    "description": "Incorpore o fluxo de pareamento de n\xFAmero white-label (QR code ou Meta Embedded Signup) no seu SaaS usando tokens de pareamento remoto e o SDK de incorpora\xE7\xE3o.",
    "section": "Integra\xE7\xF5es",
    "lang": "pt",
    "pairKey": "/integrations/embed-connect"
  },
  {
    "title": "Chamadas de Voz no Chatwoot",
    "url": "https://docs.pilotstatus.com.br/pt-BR/integrations/chatwoot-voice",
    "description": "Roteie o canal de voz nativo de WhatsApp do Chatwoot pelo Pilot Status: agentes atendem e fazem chamadas no Chatwoot enquanto seu token da Meta permanece no Pilot Status.",
    "section": "Integra\xE7\xF5es",
    "lang": "pt",
    "pairKey": "/integrations/chatwoot-voice"
  },
  {
    "title": "Painel do Pilot Status: gerencie n\xFAmeros e mensagens",
    "url": "https://docs.pilotstatus.com.br/pt-BR/dashboard/overview",
    "description": "O painel do Pilot Status permite conectar n\xFAmeros, gerenciar templates, configurar webhooks, visualizar logs e conversar ao vivo com contatos \u2014 tudo em um s\xF3 lugar.",
    "section": "Painel",
    "lang": "pt",
    "pairKey": "/dashboard/overview"
  },
  {
    "title": "Chat ao Vivo: Responda ao WhatsApp pelo Seu Painel",
    "url": "https://docs.pilotstatus.com.br/pt-BR/dashboard/live-chat",
    "description": "Use o painel de Chat ao Vivo do Pilot Status para ler e responder conversas do WhatsApp de qualquer navegador em tempo real, sem precisar recorrer ao seu celular.",
    "section": "Painel",
    "lang": "pt",
    "pairKey": "/dashboard/live-chat"
  },
  {
    "title": "Logs de Mensagens e An\xE1lises \u2014 Painel Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/dashboard/logs-analytics",
    "description": "Visualize o hist\xF3rico audit\xE1vel de mensagens, o status de entrega e as an\xE1lises em tempo real de todos os seus n\xFAmeros de WhatsApp no painel do Pilot Status.",
    "section": "Painel",
    "lang": "pt",
    "pairKey": "/dashboard/logs-analytics"
  },
  {
    "title": "Gerenciar membros do workspace no Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/dashboard/members",
    "description": "Convide colegas, reenvie ou revogue convites, mude pap\xE9is e entenda o que acontece com as chaves de API de quem sai.",
    "section": "Painel",
    "lang": "pt",
    "pairKey": "/dashboard/members"
  },
  {
    "title": "Linhas telef\xF4nicas no painel",
    "url": "https://docs.pilotstatus.com.br/pt-BR/dashboard/phone-lines",
    "description": "As telas de Linhas telef\xF4nicas do painel: a lista de linhas, a p\xE1gina de cada linha com o c\xF3digo de ativa\xE7\xE3o, a compra em tr\xEAs etapas, os webhooks das linhas e as partes de Planos que mostram o que as linhas cobram.",
    "section": "Painel",
    "lang": "pt",
    "pairKey": "/dashboard/phone-lines"
  },
  {
    "title": "Reten\xE7\xE3o de dados e modos de PII",
    "url": "https://docs.pilotstatus.com.br/pt-BR/trust/data-retention",
    "description": "Controle por quanto tempo o Pilot Status armazena o conte\xFAdo das mensagens por n\xFAmero: STORE_INDEFINITE, STORE_X_DAYS ou RELAY_ONLY \u2014 webhooks e Chatwoot continuam funcionando independentemente.",
    "section": "Confian\xE7a & Dados",
    "lang": "pt",
    "pairKey": "/trust/data-retention"
  },
  {
    "title": "Bloqueios e Banimentos no WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/trust/whatsapp-blocks",
    "description": "Reduza o risco de bloqueios e banimentos no WhatsApp: monitore as taxas de den\xFAncia de spam, aque\xE7a n\xFAmeros, colete opt-in, respeite o opt-out e varie os padr\xF5es de mensagem.",
    "section": "Confian\xE7a & Dados",
    "lang": "pt",
    "pairKey": "/trust/whatsapp-blocks"
  },
  {
    "title": "Boas Pr\xE1ticas e FAQ",
    "url": "https://docs.pilotstatus.com.br/pt-BR/trust/best-practices",
    "description": "Boas pr\xE1ticas operacionais para a API do Pilot Status \u2014 tratamento de erros, tentativas, uso de webhooks, seguran\xE7a de chaves \u2014 al\xE9m de respostas r\xE1pidas para erros comuns.",
    "section": "Confian\xE7a & Dados",
    "lang": "pt",
    "pairKey": "/trust/best-practices"
  },
  {
    "title": "Usando IA/LLMs com o Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/trust/llms",
    "description": "Aponte qualquer ferramenta de IA para o llms.txt para obter a refer\xEAncia can\xF4nica leg\xEDvel por m\xE1quina, ou conecte agentes diretamente atrav\xE9s do servidor MCP hospedado.",
    "section": "Confian\xE7a & Dados",
    "lang": "pt",
    "pairKey": "/trust/llms"
  },
  {
    "title": "Confiabilidade e Engenharia Anti-Bloqueio",
    "url": "https://docs.pilotstatus.com.br/pt-BR/trust/reliability",
    "description": "Como o Pilot Status reduz o risco de bloqueios no WhatsApp: conex\xF5es residenciais dedicadas, ritmo humano, reescrita por IA, confirma\xE7\xE3o de entrega, alertas de sa\xFAde \u2014 e o que voc\xEA deve fazer do seu lado.",
    "section": "Confian\xE7a & Dados",
    "lang": "pt",
    "pairKey": "/trust/reliability"
  },
  {
    "title": "Planos do Pilot Status: Pre\xE7os e Compara\xE7\xE3o de Recursos",
    "url": "https://docs.pilotstatus.com.br/pt-BR/plans",
    "description": "Compare os planos do Pilot Status \u2014 Free, B\xE1sico, Premium e Enterprise. Escolha a quantidade certa de conex\xF5es de WhatsApp e recursos para o seu produto.",
    "section": "Planos & Suporte",
    "lang": "pt",
    "pairKey": "/plans"
  },
  {
    "title": "Pre\xE7o e cobran\xE7a das linhas telef\xF4nicas",
    "url": "https://docs.pilotstatus.com.br/pt-BR/phone-lines-pricing",
    "description": "Quanto custa uma linha telef\xF4nica, quando cada linha \xE9 cobrada, a ordem carteira e cart\xE3o, o que acontece quando uma renova\xE7\xE3o falha \u2014 pendente, suspensa, devolvida \u2014 e onde ver as cobran\xE7as em Planos \u2192 Financeiro.",
    "section": "Planos & Suporte",
    "lang": "pt",
    "pairKey": "/phone-lines-pricing"
  },
  {
    "title": "Revenda: como a cobran\xE7a funciona e o que o seu sistema precisa controlar",
    "url": "https://docs.pilotstatus.com.br/pt-BR/reseller-billing",
    "description": "Para quem revende conex\xF5es de WhatsApp e linhas telef\xF4nicas: quando a Pilot Status cobra cada n\xFAmero e cada linha, o que acontece quando o pagamento falha, e o que o seu sistema precisa registrar para cobrar os seus clientes sem pagar por quem j\xE1 saiu.",
    "section": "Planos & Suporte",
    "lang": "pt",
    "pairKey": "/reseller-billing"
  },
  {
    "title": "FAQ do Pilot Status: Configura\xE7\xE3o, Planos e Integra\xE7\xE3o via API",
    "url": "https://docs.pilotstatus.com.br/pt-BR/faq",
    "description": "Respostas para d\xFAvidas comuns sobre o Pilot Status: configura\xE7\xE3o, API oficial vs n\xE3o oficial, migra\xE7\xE3o, planos, seguran\xE7a, webhooks e integra\xE7\xE3o com IA.",
    "section": "Planos & Suporte",
    "lang": "pt",
    "pairKey": "/faq"
  },
  {
    "title": "Changelog",
    "url": "https://docs.pilotstatus.com.br/pt-BR/changelog",
    "description": "Atualiza\xE7\xF5es do produto e mudan\xE7as de API da plataforma Pilot Status.",
    "section": "Changelog",
    "lang": "pt",
    "pairKey": "/changelog"
  },
  {
    "title": "Vis\xE3o Geral da API Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/overview",
    "description": "URL base, autentica\xE7\xE3o x-api-key, escopos de chave e erros HTTP comuns da API de WhatsApp do Pilot Status.",
    "section": "Vis\xE3o Geral",
    "lang": "pt",
    "pairKey": "/api/overview"
  },
  {
    "title": "Autentica\xE7\xE3o da API com x-api-key | Pilot Status",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/authentication",
    "description": "Autentique-se com o cabe\xE7alho x-api-key, o prefixo de chave ps_, chaves com escopo de n\xFAmero vs. escopo de tenant e rota\xE7\xE3o de chaves.",
    "section": "Vis\xE3o Geral",
    "lang": "pt",
    "pairKey": "/api/authentication"
  },
  {
    "title": "API de Workspace \u2014 membros, pap\xE9is e convites",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/workspace",
    "description": "Leia o workspace, liste membros, convide, reenvie, mude papel, escolha quais n\xFAmeros um membro v\xEA e remova \u2014 em /v1/workspace. Inclui por que escrita exige OAuth e nunca chave de API cl\xE1ssica.",
    "section": "Vis\xE3o Geral",
    "lang": "pt",
    "pairKey": "/api/workspace"
  },
  {
    "title": "Refer\xEAncia da API de Flows",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/flows",
    "description": "Endpoints REST para criar, editar, publicar, clonar e depreciar WhatsApp Flows, ler as respostas dos formul\xE1rios e configurar a chave do endpoint data_exchange.",
    "section": "Vis\xE3o Geral",
    "lang": "pt",
    "pairKey": "/api/flows"
  },
  {
    "title": "POST /v1/messages/send \u2014 Enviar uma mensagem de WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/send",
    "description": "Envie mensagens de WhatsApp de template, texto livre ou m\xEDdia direta por meio de um \xFAnico endpoint.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/send"
  },
  {
    "title": "GET /v1/messages/{messageId} \u2014 Status da Mensagem",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/status",
    "description": "Consulte o status atual de entrega de uma mensagem do WhatsApp enviada.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/status"
  },
  {
    "title": "GET /v1/messages \u2014 Listar Logs de Mensagens",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/list",
    "description": "Liste e filtre os logs de mensagens (enviadas e recebidas) do n\xFAmero de WhatsApp da chave de API.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/list"
  },
  {
    "title": "DELETE /v1/messages/cancel \u2014 Cancelar Envios Agendados",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/cancel",
    "description": "Cancele o agendamento de mensagens ainda na fila para envio futuro.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/cancel"
  },
  {
    "title": "POST /v1/messages/{id}/resend \u2014 Reenviar Mensagem que Falhou",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/resend",
    "description": "Envie novamente a requisi\xE7\xE3o guardada de uma mensagem que falhou ou foi cancelada, como uma nova mensagem.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/resend"
  },
  {
    "title": "C\xF3digos de Erro do Log",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/log-error-codes",
    "description": "Todos os valores de errorCode que uma mensagem com falha pode ter, nos endpoints p\xFAblicos de mensagens e nos Logs.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/log-error-codes"
  },
  {
    "title": "API de Grupos do WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/groups",
    "description": "Envie para, liste, crie e gerencie grupos do WhatsApp, incluindo participantes, convites e mensagens fixadas.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/groups"
  },
  {
    "title": "API de Canais do WhatsApp (Newsletters)",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/newsletters",
    "description": "Liste os canais do WhatsApp (newsletters) vinculados ao n\xFAmero conectado.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/newsletters"
  },
  {
    "title": "Enviar uma mensagem de texto \u2014 POST /v1/messages/send",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/send-text",
    "description": "Envie uma mensagem de texto livre de WhatsApp usando o modo de texto do POST /v1/messages/send com autentica\xE7\xE3o x-api-key.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/send-text"
  },
  {
    "title": "Enviar uma mensagem de m\xEDdia \u2014 POST /v1/messages/send",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/send-media",
    "description": "Envie imagem, v\xEDdeo, documento ou \xE1udio de WhatsApp usando o modo de m\xEDdia direta do POST /v1/messages/send com autentica\xE7\xE3o x-api-key.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/send-media"
  },
  {
    "title": "Enviar bot\xF5es interativos \u2014 POST /v1/messages/send",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/send-interactive",
    "description": "Adicione bot\xF5es de resposta, URL, chamada e copiar, listas de sele\xE7\xE3o \xFAnica e carross\xE9is a envios com POST /v1/messages/send, e receba os toques como webhooks de entrada normais.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/send-interactive"
  },
  {
    "title": "POST /v1/messages/read \u2014 Marcar Mensagens como Lidas",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/read",
    "description": "Envie um recibo de leitura (tique azul) para a \xFAltima mensagem recebida de um contato, sem enviar mensagem.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/read"
  },
  {
    "title": "POST /v1/messages/typing \u2014 Indicador de Digitando / Gravando",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/typing",
    "description": "Mostre um indicador ao vivo de 'digitando' ou 'gravando' para um contato, sem enviar mensagem.",
    "section": "Mensagens",
    "lang": "pt",
    "pairKey": "/api/messages/typing"
  },
  {
    "title": "API de Templates \u2014 Criar, Atualizar, Excluir",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/templates",
    "description": "Gerencie templates de mensagem do WhatsApp de forma program\xE1tica: POST/PUT/DELETE /v1/templates, examples obrigat\xF3rios, m\xEDdia de header, bot\xF5es e erros de aprova\xE7\xE3o/rejei\xE7\xE3o da Meta.",
    "section": "Modelos",
    "lang": "pt",
    "pairKey": "/api/templates"
  },
  {
    "title": "GET /v1/numbers \u2014 Listar e detalhar",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/numbers/list",
    "description": "GET /v1/numbers \u2014 Retorna todos os n\xFAmeros de WhatsApp conectados ao seu projeto Pilot Status, incluindo status, tipo e identificadores \xFAnicos.",
    "section": "N\xFAmeros",
    "lang": "pt",
    "pairKey": "/api/numbers/list"
  },
  {
    "title": "GET /v1/numbers/{id}/status \u2014 Status da conex\xE3o",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/numbers/status",
    "description": "GET /v1/numbers/{id}/status \u2014 Verifique o status de conex\xE3o em tempo real de um n\xFAmero espec\xEDfico do WhatsApp no seu projeto Pilot Status a qualquer momento.",
    "section": "N\xFAmeros",
    "lang": "pt",
    "pairKey": "/api/numbers/status"
  },
  {
    "title": "POST /v1/numbers \u2014 Criar um N\xFAmero",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/numbers/create",
    "description": "Crie um n\xFAmero de WhatsApp via API \u2014 QR code / c\xF3digo de pareamento para n\xFAmeros n\xE3o oficiais, fluxos do provedor META, regenerar QR e excluir.",
    "section": "N\xFAmeros",
    "lang": "pt",
    "pairKey": "/api/numbers/create"
  },
  {
    "title": "POST /v1/numbers/remote-pairing \u2014 Link de Pareamento Hospedado",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/numbers/remote-pairing",
    "description": "Gere um link de pareamento hospedado que seu cliente final abre para conectar o n\xFAmero de WhatsApp dele \u2014 com marca white-label e Meta Embedded Signup.",
    "section": "N\xFAmeros",
    "lang": "pt",
    "pairKey": "/api/numbers/remote-pairing"
  },
  {
    "title": "POST /v1/numbers/{id}/logout \u2014 Desconectar Inst\xE2ncia WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/numbers/logout",
    "description": "POST /v1/numbers/{id}/logout \u2014 Desconecta uma inst\xE2ncia WhatsApp sem remov\xEA-la do banco de dados.",
    "section": "N\xFAmeros",
    "lang": "pt",
    "pairKey": "/api/numbers/logout"
  },
  {
    "title": "POST /v1/numbers/{id}/pay \u2014 Pagar a cobran\xE7a do n\xFAmero extra",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/numbers/pay",
    "description": "POST /v1/numbers/{id}/pay \u2014 Paga a cobran\xE7a pendente do n\xFAmero extra de um n\xFAmero e libera o envio por ele.",
    "section": "N\xFAmeros",
    "lang": "pt",
    "pairKey": "/api/numbers/pay"
  },
  {
    "title": "PATCH /v1/numbers/{id} \u2014 Configura\xE7\xE3o do n\xFAmero",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/numbers/settings",
    "description": "PATCH /v1/numbers/{id} \u2014 pol\xEDtica de reten\xE7\xE3o, comportamento do hist\xF3rico, confirma\xE7\xE3o de leitura no envio e os advanced settings do Evolution GO de um n\xFAmero.",
    "section": "N\xFAmeros",
    "lang": "pt",
    "pairKey": "/api/numbers/settings"
  },
  {
    "title": "API de Linhas Telef\xF4nicas \u2014 Vis\xE3o Geral",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/overview",
    "description": "Alugue n\xFAmeros fixos brasileiros para ativar contas do WhatsApp Business: escopo da chave, permiss\xF5es, verifica\xE7\xE3o do titular, pre\xE7o, o ciclo de vida da linha, o fluxo do c\xF3digo de ativa\xE7\xE3o, idempot\xEAncia e todos os c\xF3digos de erro de /v1/phone-lines, inclusive dos webhooks das linhas.",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/overview"
  },
  {
    "title": "/v1/phone-lines/verification \u2014 Verifica\xE7\xE3o do Titular",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/verification",
    "description": "Verifique o titular da conta (CNPJ ou CPF, o documento que o comprova e os c\xF3digos de contato) pela API antes da primeira compra de linha telef\xF4nica: envie os dados, confirme os c\xF3digos e leia a decis\xE3o.",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/verification"
  },
  {
    "title": "GET /v1/phone-lines/available \u2014 Buscar N\xFAmeros",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/available",
    "description": "Busque os n\xFAmeros fixos brasileiros que voc\xEA pode comprar agora em um DDD. Cada resultado \xE9 exatamente o que o POST /v1/phone-lines recebe.",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/available"
  },
  {
    "title": "POST /v1/phone-lines \u2014 Comprar Linhas Telef\xF4nicas",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/purchase",
    "description": "Compre de 1 a 10 n\xFAmeros fixos brasileiros em uma requisi\xE7\xE3o. Cada n\xFAmero \xE9 cobrado e adquirido separadamente; o header Idempotency-Key \xE9 obrigat\xF3rio para que uma nova tentativa nunca compre duas vezes.",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/purchase"
  },
  {
    "title": "GET /v1/phone-lines \u2014 Listar e detalhar",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/list",
    "description": "Liste as linhas telef\xF4nicas do seu workspace ou obtenha uma linha: status, pre\xE7o, per\xEDodo atual, cancelamento e as datas de cada etapa do ciclo de vida.",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/list"
  },
  {
    "title": "DELETE /v1/phone-lines/{id} \u2014 Cancelar uma Linha",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/cancel",
    "description": "Cancele uma linha telef\xF4nica. Uma linha paga continua utiliz\xE1vel at\xE9 o fim do per\xEDodo, sem estorno; uma linha em atraso \xE9 devolvida \xE0 operadora na hora, sem garantia de que possa ser comprada de volta, e o hist\xF3rico de c\xF3digos dela \xE9 apagado.",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/cancel"
  },
  {
    "title": "POST /v1/phone-lines/{id}/activations \u2014 C\xF3digos de Ativa\xE7\xE3o",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/activation-codes",
    "description": "Obtenha o c\xF3digo de verifica\xE7\xE3o do WhatsApp de uma linha telef\xF4nica: abra uma janela de captura de 5 minutos, pe\xE7a ao WhatsApp que ligue para a linha, consulte o pedido at\xE9 o c\xF3digo transcrito chegar \u2014 ou cancele a espera para pedir de novo \u2014 e baixe a grava\xE7\xE3o da liga\xE7\xE3o.",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/activation-codes"
  },
  {
    "title": "Eventos de Webhook das Linhas \u2014 Refer\xEAncia",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/phone-lines/webhooks",
    "description": "Os webhooks do produto Linhas Telef\xF4nicas \u2014 cadastro pelo painel ou pela API (/v1/phone-lines/webhooks) e os eventos de compra, liga\xE7\xE3o e c\xF3digo de ativa\xE7\xE3o, renova\xE7\xE3o, falha de pagamento, suspens\xE3o, devolu\xE7\xE3o, cancelamento e verifica\xE7\xE3o \u2014 com payloads, headers, verifica\xE7\xE3o de assinatura e retentati\u2026",
    "section": "Linhas Telef\xF4nicas",
    "lang": "pt",
    "pairKey": "/api/phone-lines/webhooks"
  },
  {
    "title": "GET /v1/conversations \u2014 Listar Conversas",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/conversations",
    "description": "Liste as conversas do n\xFAmero conectado, ordenadas pela atividade de mensagem mais recente.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/conversations"
  },
  {
    "title": "GET /v1/messages/unread \u2014 Mensagens n\xE3o lidas",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/unread",
    "description": "Recupere todas as mensagens recebidas que ainda n\xE3o foram lidas para o n\xFAmero conectado.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/messages/unread"
  },
  {
    "title": "GET /v1/messages/group \u2014 Mensagens de Grupo",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/group-messages",
    "description": "Recupere mensagens de conversas de GRUPO para o n\xFAmero conectado.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/messages/group-messages"
  },
  {
    "title": "GET /v1/messages/history \u2014 Hist\xF3rico de Mensagens",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/messages/history",
    "description": "Recupere todo o hist\xF3rico de mensagens armazenado (conversas diretas e em grupo) do n\xFAmero conectado.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/messages/history"
  },
  {
    "title": "GET /v1/referrals \u2014 atribui\xE7\xE3o de Click-to-WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/referrals",
    "description": "Descubra de qual an\xFAncio ou post veio cada conversa e agrupe seu tr\xE1fego do WhatsApp por an\xFAncio.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/referrals"
  },
  {
    "title": "GET /v1/leads \u2014 leads do Meta Lead Ads",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/leads",
    "description": "Leia os leads que seus Formul\xE1rios Instant\xE2neos do Facebook e do Instagram captaram, com formul\xE1rio, an\xFAncio e resposta de consentimento.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/leads"
  },
  {
    "title": "API de an\xFAncios \u2014 contas de an\xFAncios da Meta e resumo por an\xFAncio",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/ads",
    "description": "Conecte as contas de an\xFAncios da Meta que d\xE3o nome aos seus an\xFAncios Click-to-WhatsApp e leia conversas, mensagens e leads do Lead Ads por an\xFAncio em /v1/ads.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/ads"
  },
  {
    "title": "API de P\xE1ginas do Lead Ads \u2014 P\xE1ginas do Facebook e Formul\xE1rios Instant\xE2neos",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/lead-pages",
    "description": "Vincule P\xE1ginas do Facebook para a captura do Meta Lead Ads, mova ou desvincule, ressincronize os leads e configure o consentimento e a mensagem autom\xE1tica de WhatsApp de cada Formul\xE1rio Instant\xE2neo em /v1/lead-pages.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/lead-pages"
  },
  {
    "title": "GET /v1/media/{mediaId} \u2014 Baixar M\xEDdia de Entrada",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/media-download",
    "description": "Baixe m\xEDdia de entrada recebida via Meta Cloud API como base64.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/media-download"
  },
  {
    "title": "GET /v1/analytics/dashboard \u2014 Analytics",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/analytics",
    "description": "Recupere os KPIs do painel e a s\xE9rie di\xE1ria de mensagens, com escopo no n\xFAmero da chave de API.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/analytics"
  },
  {
    "title": "Verificar se um N\xFAmero Est\xE1 no WhatsApp",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/check-number",
    "description": "Verifique se n\xFAmeros de telefone est\xE3o registrados no WhatsApp usando a sess\xE3o do n\xFAmero conectado.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/check-number"
  },
  {
    "title": "Etiquetas",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/labels",
    "description": "Marque contatos e grupos com etiquetas no escopo do tenant, pelo painel ou pela API de envio.",
    "section": "Conversas & Dados",
    "lang": "pt",
    "pairKey": "/api/labels"
  },
  {
    "title": "Eventos de Webhook do Pilot Status \u2014 Refer\xEAncia Completa",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/webhooks/events",
    "description": "Refer\xEAncia de todos os eventos de webhook do Pilot Status: mensagem recebida, enviada, entregue, lida, falha e eventos de conex\xE3o de n\xFAmero com os esquemas de payload.",
    "section": "Webhooks",
    "lang": "pt",
    "pairKey": "/api/webhooks/events"
  },
  {
    "title": "Configurar Webhooks no Pilot Status \u2014 API e Painel",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/webhooks/configure",
    "description": "Registre e gerencie URLs de webhook via a API do Pilot Status ou pelo painel. Assine eventos espec\xEDficos ou receba todos os eventos em um \xFAnico endpoint.",
    "section": "Webhooks",
    "lang": "pt",
    "pairKey": "/api/webhooks/configure"
  },
  {
    "title": "Chamadas do WhatsApp Business \u2014 Vis\xE3o geral",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/calls/overview",
    "description": "Receba e fa\xE7a chamadas de voz do WhatsApp pela API do Pilot Status \u2014 retransmiss\xE3o de SDP apenas para sinaliza\xE7\xE3o, softphone no navegador e cobran\xE7a pelo lado da Meta.",
    "section": "Chamadas de Voz",
    "lang": "pt",
    "pairKey": "/api/calls/overview"
  },
  {
    "title": "Refer\xEAncia da API de Chamadas",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/calls/endpoints",
    "description": "Todos os endpoints /v1/calls \u2014 iniciar, atender, rejeitar e encerrar chamadas, configura\xE7\xF5es de chamadas e permiss\xF5es de chamada.",
    "section": "Chamadas de Voz",
    "lang": "pt",
    "pairKey": "/api/calls/endpoints"
  },
  {
    "title": "Camada de API: Migre para o Pilot Status sem alterar c\xF3digo",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/layer/overview",
    "description": "A Camada de API do Pilot Status aceita requisi\xE7\xF5es compat\xEDveis com a Evolution API. Troque de provedor alterando apenas a sua base URL \u2014 sem reescrever c\xF3digo.",
    "section": "Camada de Compatibilidade",
    "lang": "pt",
    "pairKey": "/api/layer/overview"
  },
  {
    "title": "Camada de Compatibilidade Evolution GO \u2014 Refer\xEAncia da API",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/layer/evolution-go",
    "description": "Use a Camada de API Evolution GO do Pilot Status para executar requisi\xE7\xF5es compat\xEDveis com o Evolution GO. Substitua sua base URL pelo endpoint da camada do Pilot Status para migrar.",
    "section": "Camada de Compatibilidade",
    "lang": "pt",
    "pairKey": "/api/layer/evolution-go"
  },
  {
    "title": "Camada de Compatibilidade Evolution V2 \u2014 Refer\xEAncia da API",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/layer/evolution-v2",
    "description": "Migre da Evolution API V2 para o Pilot Status apontando sua base URL para a camada Evolution V2. Sem altera\xE7\xF5es de c\xF3digo nos corpos de requisi\xE7\xE3o ou handlers.",
    "section": "Camada de Compatibilidade",
    "lang": "pt",
    "pairKey": "/api/layer/evolution-v2"
  },
  {
    "title": "Camada Meta Cloud API \u2014 Refer\xEAncia da API",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/layer/meta",
    "description": "Chame a WhatsApp Cloud API (Graph API) pela camada Meta do Pilot Status. Aponte sua base URL para a camada e mantenha suas requisi\xE7\xF5es do Graph API \u2014 o Pilot troca sua chave ps_ pelo token real da Meta do n\xFAmero.",
    "section": "Camada de Compatibilidade",
    "lang": "pt",
    "pairKey": "/api/layer/meta"
  },
  {
    "title": "Chaves de API \u2014 Listar, Regenerar, Rotacionar",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/api-keys",
    "description": "Liste as chaves de API por n\xFAmero, regenere a chave de um n\xFAmero e rotacione sua pr\xF3pria chave via /v1/api-keys.",
    "section": "Conta & Cobran\xE7a",
    "lang": "pt",
    "pairKey": "/api/api-keys"
  },
  {
    "title": "N\xFAmeros extras e On Demand",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/extra-numbers",
    "description": "Compre n\xFAmeros extras de WhatsApp via /v1/subscription/extra-numbers \u2014 primeira cobran\xE7a proporcional, convers\xE3o Free \u2192 On Demand e pagamento pela carteira pr\xE9-paga ou pelo cart\xE3o salvo.",
    "section": "Conta & Cobran\xE7a",
    "lang": "pt",
    "pairKey": "/api/extra-numbers"
  },
  {
    "title": "GET /v1/meta/pricing \u2014 Pre\xE7o de Mensagem",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/pricing",
    "description": "Pre\xE7o por mensagem publicado do Meta / WhatsApp por mercado, moeda e categoria.",
    "section": "Conta & Cobran\xE7a",
    "lang": "pt",
    "pairKey": "/api/pricing"
  },
  {
    "title": "Personaliza\xE7\xE3o da P\xE1gina de Conex\xE3o (White-label)",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/branding",
    "description": "Personalize a marca da p\xE1gina p\xFAblica de conex\xE3o por tenant \u2014 logotipo, cores, t\xEDtulos, altern\xE2ncia de white-label \u2014 via painel, GET/PUT /v1/branding, sobrescritas por link ou par\xE2metros de URL.",
    "section": "Marca & Incorpora\xE7\xE3o",
    "lang": "pt",
    "pairKey": "/api/branding"
  },
  {
    "title": "POST /v1/embed/sessions \u2014 Tokens de Embed",
    "url": "https://docs.pilotstatus.com.br/pt-BR/api/embed-sessions",
    "description": "Gere tokens de embed de curta dura\xE7\xE3o servidor-a-servidor para incorporar os microfrontends white-label de Chat e Connect no seu pr\xF3prio SaaS.",
    "section": "Marca & Incorpora\xE7\xE3o",
    "lang": "pt",
    "pairKey": "/api/embed-sessions"
  }
];

// ../mcp-tools/dist/lib/docs-index.js
var LIST_LINE = /^\s*[-*]\s+\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)(?::\s*(.*?))?\s*$/;
var HEADING = /^#{2,6}\s+(.+?)\s*$/;
var SUB_INDEX_PATH = /\/_llms\/.+\.txt$/i;
var PT_PREFIX = /^\/pt-br(?=\/|$)/i;
function pageUrl(raw) {
  const u = new URL(raw);
  u.search = "";
  u.hash = "";
  u.pathname = u.pathname.replace(/\.md$/i, "").replace(/\/+$/, "") || "/";
  return u.toString();
}
function isSubIndexUrl(raw) {
  try {
    return SUB_INDEX_PATH.test(new URL(raw).pathname);
  } catch {
    return false;
  }
}
function langAndPairKey(url) {
  const path2 = new URL(url).pathname;
  if (PT_PREFIX.test(path2)) {
    return { lang: "pt", pairKey: path2.replace(PT_PREFIX, "") || "/" };
  }
  return { lang: "en", pairKey: path2 };
}
function parseLlmsIndex(text) {
  const entries = [];
  const subIndexes = [];
  const seen = /* @__PURE__ */ new Set();
  let section = "";
  for (const line of text.split(/\r?\n/)) {
    const heading = HEADING.exec(line);
    if (heading) {
      section = heading[1];
      continue;
    }
    const m = LIST_LINE.exec(line);
    if (!m)
      continue;
    const [, title, href, description = ""] = m;
    if (isSubIndexUrl(href)) {
      if (!subIndexes.includes(href))
        subIndexes.push(href);
      continue;
    }
    let url;
    try {
      url = pageUrl(href);
    } catch {
      continue;
    }
    if (seen.has(url))
      continue;
    seen.add(url);
    entries.push({
      title: title.trim(),
      url,
      description: description.trim(),
      section,
      ...langAndPairKey(url)
    });
  }
  return { entries, subIndexes };
}
function mergeEntries(lists) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const list of lists) {
    for (const e of list) {
      if (seen.has(e.url))
        continue;
      seen.add(e.url);
      out.push(e);
    }
  }
  return out;
}

// ../mcp-tools/dist/lib/docs-search.js
var DOCS_SEARCH_MIN_LIMIT = 3;
var DOCS_SEARCH_MAX_LIMIT = 5;
var STOPWORDS = /* @__PURE__ */ new Set([
  // English
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "can",
  "do",
  "does",
  "for",
  "from",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "the",
  "to",
  "what",
  "when",
  "where",
  "which",
  "why",
  "with",
  "you",
  "your",
  "get",
  "use",
  // Portuguese (accents already stripped)
  "o",
  "os",
  "as",
  "um",
  "uma",
  "uns",
  "umas",
  "e",
  "ou",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "ao",
  "aos",
  "para",
  "pra",
  "por",
  "com",
  "sem",
  "que",
  "qual",
  "quais",
  "como",
  "onde",
  "quando",
  "porque",
  "eu",
  "meu",
  "minha",
  "meus",
  "minhas",
  "se",
  "posso",
  "pode",
  "fazer",
  "faco",
  "sobre",
  "seu",
  "sua",
  "isso",
  "esse",
  "essa",
  "este",
  "esta",
  "ja",
  "nao",
  "mais"
]);
var PT_HINTS = /* @__PURE__ */ new Set([
  "como",
  "para",
  "pra",
  "que",
  "qual",
  "quais",
  "onde",
  "quando",
  "nao",
  "meu",
  "minha",
  // Not "do", "no", "a": English words too.
  "uma",
  "um",
  "da",
  "dos",
  "das",
  "na",
  "nos",
  "nas",
  "com",
  "sem",
  "por",
  "posso",
  "fazer",
  "configurar",
  "enviar",
  "receber",
  "criar",
  "mensagem",
  "mensagens",
  "numero",
  "numeros",
  "erro",
  "conectar",
  "painel",
  "cobranca",
  "plano"
]);
var ERROR_CODE = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/;
var ERROR_CODE_PAGE = /\berror[\s-]?codes?\b|\bcodigos? de erro\b/;
var ERROR_WORD = /\berrors?\b|\berros?\b/;
function normalizeText(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
function stem(token) {
  return token.length > 3 && token.endsWith("s") ? token.slice(0, -1) : token;
}
function tokenize(s) {
  return normalizeText(s).split(/[^a-z0-9]+/).filter((t) => t.length >= 2 && !STOPWORDS.has(t)).map(stem);
}
function commonPrefix(a, b) {
  const n = Math.min(a.length, b.length);
  let i = 0;
  while (i < n && a[i] === b[i])
    i++;
  return i;
}
function wordMatch(q, d) {
  if (q === d)
    return 1;
  const cp = commonPrefix(q, d);
  return cp >= 4 && cp >= 0.75 * Math.min(q.length, d.length) ? 0.6 : 0;
}
var SAME_LANG_BOOST = 1.25;
var FIELD_WEIGHTS = { title: 3, path: 2, section: 1, description: 1 };
function pathText(url) {
  return new URL(url).pathname.replace(/^\/pt-br(?=\/|$)/i, "");
}
function buildSearchIndex(entries) {
  const docs = entries.map((entry, order) => {
    const path2 = pathText(entry.url);
    return {
      entry,
      order,
      fields: {
        title: new Set(tokenize(entry.title)),
        path: new Set(tokenize(path2)),
        section: new Set(tokenize(entry.section)),
        description: new Set(tokenize(entry.description))
      },
      titleAndPath: normalizeText(`${entry.title} ${path2.replace(/[/_-]+/g, " ")}`),
      all: normalizeText(`${entry.title} ${entry.description}`)
    };
  });
  const df = /* @__PURE__ */ new Map();
  for (const doc of docs) {
    const seen = /* @__PURE__ */ new Set();
    for (const set of Object.values(doc.fields))
      for (const t of set)
        seen.add(t);
    for (const t of seen)
      df.set(t, (df.get(t) ?? 0) + 1);
  }
  const n = Math.max(docs.length, 1);
  const idf = /* @__PURE__ */ new Map();
  for (const [t, count] of df)
    idf.set(t, Math.log(1 + n / count));
  return { docs, idf };
}
function scoreDoc(index, doc, queryTokens, errorCode) {
  let score = 0;
  let matched = 0;
  for (const q of queryTokens) {
    let best = 0;
    for (const field of Object.keys(FIELD_WEIGHTS)) {
      for (const d of doc.fields[field]) {
        const m = wordMatch(q, d);
        if (m === 0)
          continue;
        const w = FIELD_WEIGHTS[field] * m * (index.idf.get(m === 1 ? q : d) ?? 0);
        if (w > best)
          best = w;
      }
    }
    if (best > 0)
      matched++;
    score += best;
  }
  if (queryTokens.length > 0)
    score *= 0.5 + 0.5 * matched / queryTokens.length;
  if (errorCode) {
    if (ERROR_CODE_PAGE.test(doc.titleAndPath))
      score += 20;
    else if (score > 0 && ERROR_CODE_PAGE.test(doc.all))
      score += 8;
    else if (score > 0 && ERROR_WORD.test(doc.all))
      score += 3;
  }
  return score;
}
function queryLang(query) {
  if (/[ãõçáéíóúâêôà]/i.test(query))
    return "pt";
  const words = normalizeText(query).split(/[^a-z0-9]+/);
  return words.some((w) => PT_HINTS.has(w)) ? "pt" : "en";
}
function clampLimit(limit) {
  if (limit === void 0 || !Number.isFinite(limit))
    return DOCS_SEARCH_MAX_LIMIT;
  return Math.min(DOCS_SEARCH_MAX_LIMIT, Math.max(DOCS_SEARCH_MIN_LIMIT, Math.trunc(limit)));
}
function searchDocs(index, query, limit) {
  const max = clampLimit(limit);
  const queryTokens = [...new Set(tokenize(query))];
  const errorCode = ERROR_CODE.test(query);
  if (queryTokens.length === 0 && !errorCode)
    return [];
  const lang = queryLang(query);
  const best = /* @__PURE__ */ new Map();
  for (const doc of index.docs) {
    const raw = scoreDoc(index, doc, queryTokens, errorCode);
    if (raw <= 0)
      continue;
    const score = doc.entry.lang === lang ? raw * SAME_LANG_BOOST : raw;
    const key = doc.entry.pairKey;
    const current = best.get(key);
    if (!current || score > current.score)
      best.set(key, { doc, score });
  }
  return [...best.values()].sort((a, b) => b.score - a.score || a.doc.order - b.doc.order).slice(0, max).map(({ doc }) => ({ title: doc.entry.title, url: doc.entry.url, description: doc.entry.description }));
}

// ../mcp-tools/dist/lib/docs-source.js
var DOCS_DEFAULT_BASE = "https://docs.pilotstatus.com.br";
var DOCS_INDEX_TTL_MS = 6 * 60 * 60 * 1e3;
var DOCS_INDEX_RETRY_MS = 5 * 60 * 1e3;
var DOCS_FETCH_TIMEOUT_MS = 3e3;
var DOCS_MAX_BYTES = 2 * 1024 * 1024;
var DOCS_MAX_SUB_INDEXES = 4;
function followSubIndex(url) {
  return !/playground/i.test(new URL(url).pathname);
}
var DocsIndexSource = class {
  baseUrl;
  fetchImpl;
  now;
  ttlMs;
  retryMs;
  timeoutMs;
  fallback;
  cached = null;
  inFlight = null;
  constructor(opts = {}) {
    this.baseUrl = (opts.baseUrl ?? DOCS_DEFAULT_BASE).replace(/\/+$/, "");
    this.fetchImpl = opts.fetch ?? ((...args) => fetch(...args));
    this.now = opts.now ?? Date.now;
    this.ttlMs = opts.ttlMs ?? DOCS_INDEX_TTL_MS;
    this.retryMs = opts.retryMs ?? DOCS_INDEX_RETRY_MS;
    this.timeoutMs = opts.timeoutMs ?? DOCS_FETCH_TIMEOUT_MS;
    this.fallback = opts.fallback ?? DOCS_INDEX_FALLBACK;
  }
  /** The current index: cached, refreshed in the background when stale, never throws. */
  async get() {
    const cached = this.cached;
    if (cached) {
      if (this.now() >= cached.expiresAt)
        void this.refresh();
      return cached.snapshot;
    }
    return this.refresh();
  }
  /** Single-flight: concurrent callers share one fetch. */
  refresh() {
    if (!this.inFlight) {
      this.inFlight = this.load().finally(() => {
        this.inFlight = null;
      });
    }
    return this.inFlight;
  }
  async load() {
    const previous = this.cached?.snapshot.source === "live" ? this.cached.snapshot : null;
    let fetched = { entries: [], complete: false };
    try {
      fetched = await this.fetchLive();
    } catch {
    }
    if (fetched.entries.length > 0) {
      if (fetched.complete) {
        return this.store(fetched.entries, "live", this.ttlMs);
      }
      const filler = previous?.entries ?? this.fallback;
      return this.store(mergeEntries([fetched.entries, filler]), "live", this.retryMs);
    }
    if (previous)
      return this.store(previous.entries, "live", this.retryMs, previous);
    return this.store(this.fallback, "fallback", this.retryMs);
  }
  store(entries, source, forMs, reuse) {
    const snapshot = reuse ?? { entries, search: buildSearchIndex(entries), source };
    this.cached = { snapshot, expiresAt: this.now() + forMs };
    return snapshot;
  }
  fetchLive() {
    return fetchDocsIndex({ baseUrl: this.baseUrl, fetch: this.fetchImpl, timeoutMs: this.timeoutMs });
  }
};
async function readCappedText(res, maxBytes, url) {
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Error(`GET ${url} -> ${declared} bytes, over the ${maxBytes}-byte cap`);
  }
  if (!res.body)
    return "";
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done)
      break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => void 0);
      throw new Error(`GET ${url} -> over the ${maxBytes}-byte cap`);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
function isSameOriginHttps(url, base) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.origin === new URL(base).origin;
  } catch {
    return false;
  }
}
async function fetchDocsIndex(opts = {}) {
  const base = (opts.baseUrl ?? DOCS_DEFAULT_BASE).replace(/\/+$/, "");
  const fetchImpl = opts.fetch ?? fetch;
  const timeoutMs = opts.timeoutMs ?? DOCS_FETCH_TIMEOUT_MS;
  const maxBytes = opts.maxBytes ?? DOCS_MAX_BYTES;
  const getText = async (url) => {
    const res = await fetchImpl(url, {
      headers: { "user-agent": "pilot-status-docs-search" },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "error"
    });
    if (!res.ok)
      throw new Error(`GET ${url} -> HTTP ${res.status}`);
    return readCappedText(res, maxBytes, url);
  };
  const root = parseLlmsIndex(await getText(`${base}/llms.txt`));
  const subs = root.subIndexes.filter((url) => isSameOriginHttps(url, base)).filter(followSubIndex).slice(0, DOCS_MAX_SUB_INDEXES);
  let complete = true;
  const children = await Promise.all(subs.map((url) => getText(url).then((text) => parseLlmsIndex(text).entries).catch(() => {
    complete = false;
    return [];
  })));
  return { entries: mergeEntries([root.entries, ...children]), complete };
}
var defaultDocsIndexSource = new DocsIndexSource();

// ../mcp-tools/dist/tools/docs.js
var DOCS_SEARCH_DESCRIPTION = "Search the Pilot Status documentation and get the 3\u20135 most relevant pages (title, URL, description). Call it when the user asks how to do something on Pilot Status, and when another tool returns an error \u2014 search the error code (e.g. MEDIA_TRANSCODE_FAILED). Portuguese or English queries.";
function createDocsSearchTool(source) {
  return defineTool({
    name: "docs_search",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    description: DOCS_SEARCH_DESCRIPTION,
    noCredential: true,
    inputSchema: {
      query: external_exports.string().min(1).max(500).describe("What to look for: a question, keywords or an error code."),
      // Coerced: several MCP clients send every argument as a string.
      limit: external_exports.coerce.number().int().min(DOCS_SEARCH_MIN_LIMIT).max(DOCS_SEARCH_MAX_LIMIT).optional().describe(`Pages to return, ${DOCS_SEARCH_MIN_LIMIT}\u2013${DOCS_SEARCH_MAX_LIMIT} (default ${DOCS_SEARCH_MAX_LIMIT}).`)
    },
    handler: async (_client, args) => {
      const query = String(args.query ?? "");
      const limit = typeof args.limit === "number" ? args.limit : void 0;
      const snapshot = await source.get();
      return {
        query,
        results: searchDocs(snapshot.search, query, limit),
        source: snapshot.source
      };
    }
  });
}
var docsSearch = createDocsSearchTool(defaultDocsIndexSource);
var docsTools = [docsSearch];

// ../mcp-tools/dist/tools/index.js
var toolGroups = {
  messages: messageTools,
  stories: storyTools,
  conversations: conversationTools,
  referrals: referralTools,
  leads: leadTools,
  ads: adsTools,
  groups: groupTools,
  numbers: numberTools,
  templates: templateTools,
  flows: flowTools,
  branding: brandingTools,
  analytics: analyticsTools,
  "api-keys": apiKeyTools,
  subscription: subscriptionTools,
  media: mediaTools,
  billing: billingTools,
  webhooks: webhookTools,
  calls: callTools,
  chatwoot: chatwootTools,
  pricing: pricingTools,
  workspace: workspaceTools,
  "phone-lines": phoneLineTools,
  "workspace-webhooks": workspaceWebhookTools,
  workspaces: workspacesTools,
  docs: docsTools
};
var tools = Object.values(toolGroups).flat();

// ../mcp-tools/dist/agent-tools.js
var toolsByName = new Map(tools.map((t) => [t.name, t]));
function toOpenAiFunctionTool(tool) {
  const parameters = zodToJsonSchema(external_exports.object(tool.inputSchema), {
    $refStrategy: "none"
  });
  delete parameters.$schema;
  return {
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters
    }
  };
}
var chatTools = tools.map(toOpenAiFunctionTool);

// ../mcp-tools/dist/agent-runtime.js
var NO_CREDENTIAL_TOOL_NAMES = new Set(tools.filter((t) => t.noCredential).map((t) => t.name));
var toolByName = new Map(tools.map((t) => [t.name, t]));

// ../mcp-tools/dist/code-mode/declarations.js
var numberSelectorSchema = external_exports.string().min(1).optional();

// ../mcp-tools/dist/discovery/server-card.js
var MCP_PUBLIC_ORIGIN = "https://mcp.pilotstatus.com.br";
var MCP_PUBLIC_ENDPOINT = `${MCP_PUBLIC_ORIGIN}/mcp`;

// src/catalog.ts
var SEND_TOOLS = /* @__PURE__ */ new Set([
  "messages_send",
  "stories_send",
  "groups_create",
  "group_participants_add",
  "call_initiate",
  "call_play"
]);
var CHARGE_GROUPS = /* @__PURE__ */ new Set(["billing", "subscription", "phone-lines"]);
function confirmReasonOf(group, tool) {
  if (tool.requiresConfirmToken || tool.annotations.destructiveHint) return "destructive";
  if (CHARGE_GROUPS.has(group) && !tool.annotations.readOnlyHint) return "charge";
  if (SEND_TOOLS.has(tool.name)) return "send";
  return null;
}
function buildCatalog(groups = toolGroups) {
  return Object.entries(groups).flatMap(
    ([group, list]) => list.map((tool) => {
      const confirmReason = confirmReasonOf(group, tool);
      return { name: tool.name, group, tool, gated: confirmReason !== null, confirmReason };
    })
  );
}
function findTool(catalog, name) {
  return catalog.find((e) => e.name === name);
}

// src/version.ts
var CLI_VERSION = "0.1.1";

// src/http.ts
function clientMode(env = process.env) {
  const forced = env.PILOT_STATUS_CLIENT_MODE;
  if (forced === "skill" || forced === "terminal") return forced;
  return env.CLAUDECODE || env.CODEX_SANDBOX || env.CODEX_HOME ? "skill" : "terminal";
}
function userAgent(env = process.env) {
  return `pilot-status-cli/${CLI_VERSION} (${clientMode(env)}; node/${process.versions.node}; ${process.platform})`;
}
function clientHeader(env = process.env) {
  return `cli/${CLI_VERSION}; mode=${clientMode(env)}`;
}
function headersObject(init) {
  const out = {};
  new Headers(init?.headers).forEach((v, k) => out[k] = v);
  return out;
}
function createCliFetch(opts = {}) {
  const base = opts.base ?? fetch;
  const sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const maxRetries = opts.maxRetries ?? 3;
  return (async (input, init) => {
    const headers = headersObject(init);
    headers["user-agent"] = userAgent(opts.env);
    headers["x-pilot-status-client"] = clientHeader(opts.env);
    const method = (init?.method ?? "GET").toUpperCase();
    let refreshed = false;
    for (let attempt = 0; ; attempt++) {
      const res = await base(input, { ...init, headers });
      if (res.status === 401 && !refreshed && headers["authorization"] && opts.onUnauthorized) {
        refreshed = true;
        const token = await opts.onUnauthorized();
        if (token) {
          headers["authorization"] = `Bearer ${token}`;
          continue;
        }
        return res;
      }
      if (res.status === 429 && method === "GET" && attempt < maxRetries) {
        const retryAfter = Number(res.headers.get("retry-after"));
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 30) * 1e3 : 1e3 * 2 ** attempt;
        await sleep(waitMs);
        continue;
      }
      return res;
    }
  });
}

// src/oauth.ts
import { createServer } from "node:http";

// src/pkce.ts
import { createHash as createHash3, randomBytes as randomBytes2 } from "node:crypto";
function createPkcePair() {
  const verifier = randomBytes2(32).toString("base64url");
  return { verifier, challenge: challengeFor(verifier) };
}
function challengeFor(verifier) {
  return createHash3("sha256").update(verifier).digest("base64url");
}
function createState() {
  return randomBytes2(16).toString("base64url");
}

// src/oauth.ts
var CLI_SCOPES = [
  "messages:send",
  "messages:read",
  "conversations:read",
  "numbers:read",
  "numbers:write",
  "templates:read",
  "templates:write",
  "analytics:read",
  "flows:read"
];
var CLIENT_NAME = "Pilot Status CLI";
var CALLBACK_PATH = "/callback";
var OAuthError = class extends Error {
  constructor(message, code2) {
    super(message);
    this.code = code2;
    this.name = "OAuthError";
  }
};
function apiResource(baseUrl) {
  return `${baseUrl}/v1`;
}
async function discover(baseUrl, fetchImpl = fetch) {
  const fallback = {
    authorization_endpoint: `${baseUrl}/api/oauth/authorize`,
    token_endpoint: `${baseUrl}/api/oauth/token`,
    registration_endpoint: `${baseUrl}/api/oauth/register`,
    revocation_endpoint: `${baseUrl}/api/oauth/revoke`
  };
  try {
    const res = await fetchImpl(`${baseUrl}/.well-known/oauth-authorization-server`, {
      headers: { accept: "application/json" }
    });
    if (!res.ok) return fallback;
    const doc = await res.json();
    return {
      authorization_endpoint: doc.authorization_endpoint ?? fallback.authorization_endpoint,
      token_endpoint: doc.token_endpoint ?? fallback.token_endpoint,
      registration_endpoint: doc.registration_endpoint ?? fallback.registration_endpoint,
      revocation_endpoint: doc.revocation_endpoint ?? fallback.revocation_endpoint
    };
  } catch {
    return fallback;
  }
}
async function registerClient(endpoints, redirectUri, fetchImpl = fetch) {
  const res = await fetchImpl(endpoints.registration_endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ redirect_uris: [redirectUri], client_name: CLIENT_NAME })
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.client_id) {
    throw new OAuthError(body.error_description ?? `Client registration failed (HTTP ${res.status})`, "registration_failed");
  }
  return body.client_id;
}
function buildAuthorizeUrl(input) {
  const url = new URL(input.endpoints.authorization_endpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", input.clientId);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("code_challenge", input.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("state", input.state);
  url.searchParams.set("scope", CLI_SCOPES.join(" "));
  url.searchParams.set("resource", input.resource);
  return url.toString();
}
function parseRedirect(raw, expectedState) {
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new OAuthError("That is not a URL. Paste the full address from the browser bar.", "invalid_redirect");
  }
  const error = url.searchParams.get("error");
  if (error) {
    throw new OAuthError(url.searchParams.get("error_description") ?? error, error);
  }
  if (url.searchParams.get("state") !== expectedState) {
    throw new OAuthError("The state does not match this login. Start again with `pilot-status login`.", "state_mismatch");
  }
  const code2 = url.searchParams.get("code");
  if (!code2) throw new OAuthError("The URL has no authorization code.", "invalid_redirect");
  return code2;
}
async function tokenRequest(endpoints, form, fetchImpl) {
  const res = await fetchImpl(endpoints.token_endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(form).toString()
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token || !body.refresh_token) {
    throw new OAuthError(body.error_description ?? `Token request failed (HTTP ${res.status})`, body.error ?? "token_failed");
  }
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresAt: Date.now() + (body.expires_in ?? 3600) * 1e3,
    scope: body.scope ?? ""
  };
}
function exchangeCode(endpoints, input, fetchImpl = fetch) {
  return tokenRequest(
    endpoints,
    {
      grant_type: "authorization_code",
      code: input.code,
      client_id: input.clientId,
      redirect_uri: input.redirectUri,
      code_verifier: input.verifier
    },
    fetchImpl
  );
}
function refreshTokens(endpoints, input, fetchImpl = fetch) {
  return tokenRequest(
    endpoints,
    { grant_type: "refresh_token", refresh_token: input.refreshToken, client_id: input.clientId },
    fetchImpl
  );
}
async function revokeToken(endpoints, token, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(endpoints.revocation_endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token, token_type_hint: "refresh_token" }).toString()
    });
    return res.ok;
  } catch {
    return false;
  }
}
var DONE_PAGE = '<!doctype html><meta charset=utf-8><title>Pilot Status CLI</title><body style="font-family:system-ui;padding:3rem"><h1>Pilot Status CLI</h1><p>Login complete. You can close this tab and go back to the terminal.</p>';
async function startLoopback() {
  let resolveUrl;
  const waitForRedirect = new Promise((r) => resolveUrl = r);
  let port = 0;
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname !== CALLBACK_PATH) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(DONE_PAGE);
    resolveUrl(`http://127.0.0.1:${port}${req.url}`);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  port = server.address().port;
  return {
    redirectUri: `http://127.0.0.1:${port}${CALLBACK_PATH}`,
    waitForRedirect,
    close: () => new Promise((r) => server.close(() => r()))
  };
}
async function login(input, deps) {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const endpoints = await discover(input.baseUrl, fetchImpl);
  const receiver = await (deps.startReceiver ?? startLoopback)();
  try {
    const clientId = input.clientId ?? await registerClient(endpoints, receiver.redirectUri, fetchImpl);
    const { verifier, challenge } = createPkcePair();
    const state = createState();
    const url = buildAuthorizeUrl({
      endpoints,
      clientId,
      redirectUri: receiver.redirectUri,
      challenge,
      state,
      resource: apiResource(input.baseUrl)
    });
    let redirect;
    const opened = !input.noBrowser && deps.openBrowser(url);
    if (opened) {
      deps.say("Opening the browser to log in to Pilot Status. If it did not open, use this URL:");
      deps.say(url);
      redirect = await receiver.waitForRedirect;
    } else {
      deps.say("Open this URL in a browser, log in and approve access:");
      deps.say(url);
      deps.say("Then paste here the full URL the browser ended on (it may show an error page; that is fine):");
      const pasted = deps.askPaste().then((line) => {
        if (line === null) throw new OAuthError("No terminal to paste into. Use `pilot-status login --api-key`.", "no_tty");
        return line;
      });
      redirect = await Promise.race([receiver.waitForRedirect, pasted]);
    }
    const code2 = parseRedirect(redirect, state);
    const tokens = await exchangeCode(
      endpoints,
      { code: code2, clientId, redirectUri: receiver.redirectUri, verifier },
      fetchImpl
    );
    return { ...tokens, clientId };
  } finally {
    await receiver.close();
  }
}

// src/mask.ts
var PHONE_RUN = /\+?\d{8,}/g;
function maskPhonesInText(text) {
  return text.replace(PHONE_RUN, (run) => `***${run.slice(-4)}`);
}
function maskPhones(value) {
  if (typeof value === "string") return maskPhonesInText(value);
  if (Array.isArray(value)) return value.map(maskPhones);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, maskPhones(v)])
    );
  }
  return value;
}

// src/runner.ts
var EXIT_OK = 0;
var EXIT_ERROR = 1;
var EXIT_USAGE = 2;
var EXIT_CONFIRM = 3;
var EXIT_AUTH = 4;
function makeClient(cfg) {
  return new ApiClient({
    baseUrl: cfg.baseUrl,
    apiKey: cfg.apiKey,
    bearer: cfg.bearer,
    numberId: cfg.numberId,
    workspaceId: cfg.workspaceId,
    fetchImpl: cfg.fetchImpl
  });
}
function createDryRun(base) {
  const run = {
    stopped: null,
    fetch: (async (input, init) => {
      const method = (init?.method ?? "GET").toUpperCase();
      if (method === "GET" || method === "HEAD") return base(input, init);
      const url = new URL(String(input));
      let body = init?.body ?? null;
      if (typeof body === "string") {
        try {
          body = JSON.parse(body);
        } catch {
        }
      }
      run.stopped = { method, path: `${url.pathname}${url.search}`, body };
      throw new Error("dry-run: stopped before the first write");
    })
  };
  return run;
}
function parseArgs(entry, raw) {
  const parsed = external_exports.object(entry.tool.inputSchema).strict().safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.flatten() };
  return { ok: true, args: parsed.data };
}
function isConfirmationRequired(v) {
  return !!v && typeof v === "object" && v.status === "CONFIRMATION_REQUIRED";
}
var CONFIRM_NEXT = "Nothing was changed. Show this preview to the user. Only after they explicitly say yes, run the SAME command again with --yes.";
var CONFIRM_NEXT_SEND = CONFIRM_NEXT + " This SENDS to a third party and cannot be undone. Unattended jobs (CI/cron) set PILOT_STATUS_ALLOW_SEND=1 instead; an agent never sets it.";
function errorOutput(err) {
  if (err instanceof ApiError) {
    return {
      exitCode: err.status === 401 ? 4 : EXIT_ERROR,
      output: maskPhones({ error: err.message, status: err.status, code: err.code, details: err.details })
    };
  }
  return { exitCode: EXIT_ERROR, output: { error: err instanceof Error ? err.message : String(err) } };
}
async function runTool(entry, rawArgs, cfg, yes, allowSend = false) {
  const parsed = parseArgs(entry, rawArgs);
  if (!parsed.ok) return { exitCode: EXIT_USAGE, output: { error: "Invalid arguments", tool: entry.name, issues: parsed.error } };
  const args = parsed.args;
  try {
    if (entry.tool.requiresConfirmToken) {
      const first = await entry.tool.handler(makeClient(cfg), args);
      if (!isConfirmationRequired(first)) return { exitCode: EXIT_OK, output: first };
      if (!yes) {
        return {
          exitCode: EXIT_CONFIRM,
          output: maskPhones({ status: "CONFIRMATION_REQUIRED", tool: entry.name, preview: first.preview, next_step: CONFIRM_NEXT })
        };
      }
      return { exitCode: EXIT_OK, output: await entry.tool.handler(makeClient(cfg), { ...args, confirm_token: first.confirm_token }) };
    }
    const waived = entry.confirmReason === "send" && allowSend;
    if (entry.gated && !yes && !waived) {
      const dry = createDryRun(cfg.fetchImpl);
      try {
        return { exitCode: EXIT_OK, output: await entry.tool.handler(makeClient({ ...cfg, fetchImpl: dry.fetch }), args) };
      } catch (err) {
        if (!dry.stopped) throw err;
        return {
          exitCode: EXIT_CONFIRM,
          output: maskPhones({
            status: "CONFIRMATION_REQUIRED",
            tool: entry.name,
            reason: entry.confirmReason,
            request: dry.stopped,
            next_step: entry.confirmReason === "send" ? CONFIRM_NEXT_SEND : CONFIRM_NEXT
          })
        };
      }
    }
    return { exitCode: EXIT_OK, output: await entry.tool.handler(makeClient(cfg), args) };
  } catch (err) {
    return errorOutput(err);
  }
}
async function runRaw(method, path2, body, cfg, yes) {
  const m = method.toUpperCase();
  if (!/^\/v1\//.test(path2)) return { exitCode: EXIT_USAGE, output: { error: "The path must start with /v1/" } };
  if (m !== "GET" && !yes) {
    return { exitCode: EXIT_CONFIRM, output: maskPhones({ status: "CONFIRMATION_REQUIRED", request: { method: m, path: path2, body }, next_step: CONFIRM_NEXT }) };
  }
  try {
    return { exitCode: EXIT_OK, output: await makeClient(cfg).request(m, path2, body === void 0 ? {} : { body }) };
  } catch (err) {
    return errorOutput(err);
  }
}

// src/session.ts
var DEFAULT_BASE_URL = "https://pilotstatus.com.br";
var REFRESH_MARGIN_MS = 6e4;
var AuthRequiredError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "AuthRequiredError";
  }
};
function baseUrlFrom(env) {
  return (env.PILOT_STATUS_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
}
function profileName(store2, explicit, env) {
  return explicit ?? env.PILOT_STATUS_PROFILE ?? store2.load().defaultProfile;
}
var Session = class {
  constructor(store2, lockDir, env, fetchImpl = fetch, now = Date.now) {
    this.store = store2;
    this.lockDir = lockDir;
    this.env = env;
    this.fetchImpl = fetchImpl;
    this.now = now;
  }
  async resolve(explicitProfile) {
    const envKey = this.env.PILOT_STATUS_API_KEY?.trim();
    if (envKey) return { kind: "api_key", apiKey: envKey, baseUrl: baseUrlFrom(this.env) };
    const name = profileName(this.store, explicitProfile, this.env);
    const profile = name ? this.store.getProfile(name) : void 0;
    if (!name || !profile) {
      throw new AuthRequiredError(
        name ? `No profile "${name}". Run \`pilot-status login --profile ${name}\`.` : "Not logged in. Run `pilot-status login` (or set PILOT_STATUS_API_KEY)."
      );
    }
    if (profile.kind === "api_key") return { kind: "api_key", apiKey: profile.apiKey, baseUrl: profile.baseUrl, profile: name };
    if (profile.expiresAt - this.now() > REFRESH_MARGIN_MS) {
      return { kind: "oauth", accessToken: profile.accessToken, baseUrl: profile.baseUrl, profile: name };
    }
    return { kind: "oauth", accessToken: await this.refresh(name), baseUrl: profile.baseUrl, profile: name };
  }
  /**
   * Rotates the refresh token under the cross-process lock and PERSISTS the new pair
   * before returning it: the old refresh token is dead the moment the server answers.
   * Re-reads the profile inside the lock — another process may already have rotated.
   */
  async refresh(name, force = false) {
    return withLock(this.lockDir, async () => {
      const current = this.store.getProfile(name);
      if (!current || current.kind !== "oauth") throw new AuthRequiredError(`No OAuth profile "${name}".`);
      if (!force && current.expiresAt - this.now() > REFRESH_MARGIN_MS) return current.accessToken;
      const endpoints = await discover(current.baseUrl, this.fetchImpl);
      try {
        const next = await refreshTokens(
          endpoints,
          { refreshToken: current.refreshToken, clientId: current.clientId },
          this.fetchImpl
        );
        const updated = { ...current, ...next };
        this.store.putProfile(name, updated);
        return next.accessToken;
      } catch (err) {
        if (err instanceof OAuthError && err.code === "invalid_grant") {
          throw new AuthRequiredError(`The login of profile "${name}" expired or was revoked. Run \`pilot-status login --profile ${name}\`.`);
        }
        throw err;
      }
    });
  }
};

// src/cli.ts
var HELP = `pilot-status ${CLI_VERSION} \u2014 the Pilot Status public API from the terminal or an AI agent.

Auth
  pilot-status login [--profile <name>] [--no-browser]   OAuth login in the browser (one profile per workspace)
  pilot-status login --api-key [--profile <name>]        store an API key read from stdin
  pilot-status logout [--profile <name>]                 revoke and forget a profile
  pilot-status whoami                                    the workspace the current credential acts on
  pilot-status profiles                                  list profiles (alias: workspaces)
  pilot-status use <profile>                             make a profile the default
  PILOT_STATUS_API_KEY=ps_...                            overrides any profile (CI, servers)

API
  pilot-status tools [--group <group>]                   list every command (one per public API tool)
  pilot-status describe <tool>                           description + JSON Schema of its arguments
  pilot-status run <tool> [--json '<object>'|@file|-]    call it; prints JSON
        [--number <whatsapp-number-id>] [--workspace <id>] [--profile <name>] [--yes]
  pilot-status api <METHOD> </v1/path> [--json ...]      raw request (any write needs --yes)

Destructive or paid actions, and SENDS to third parties (messages, templates, stories,
groups, calls), print a PREVIEW and exit 3 without changing anything.
Re-run with --yes only after the user explicitly confirms.
PILOT_STATUS_ALLOW_SEND=1 lets unattended jobs (CI/cron) send without --yes.
Exit codes: 0 ok, 1 error, 2 usage, 3 confirmation required, 4 login required.`;
function print(deps, value, pretty) {
  deps.out(JSON.stringify(value, null, pretty ? 2 : 0));
}
async function readJsonFlag(raw, deps) {
  if (raw === void 0) return { ok: true, value: void 0 };
  let text = raw;
  try {
    if (raw === "-") text = await deps.readStdin();
    else if (raw.startsWith("@")) text = readFileSync2(raw.slice(1), "utf8");
    return { ok: true, value: JSON.parse(text) };
  } catch (err) {
    return { ok: false, error: `--json is not valid JSON: ${err.message}` };
  }
}
async function clientConfig(deps, session, flags) {
  const cred = await session.resolve(flagString(flags, "profile"));
  const fetchImpl = createCliFetch({
    base: deps.fetchImpl,
    env: deps.env,
    sleep: deps.sleep,
    onUnauthorized: cred.kind === "oauth" ? () => session.refresh(cred.profile, true).catch(() => null) : void 0
  });
  return {
    baseUrl: cred.baseUrl,
    apiKey: cred.kind === "api_key" ? cred.apiKey : void 0,
    bearer: cred.kind === "oauth" ? cred.accessToken : void 0,
    numberId: flagString(flags, "number") ?? deps.env.PILOT_STATUS_NUMBER_ID,
    workspaceId: flagString(flags, "workspace") ?? deps.env.PILOT_STATUS_WORKSPACE_ID,
    fetchImpl
  };
}
async function workspaceName(cfg) {
  const r = await runRaw("GET", "/v1/workspace", void 0, cfg, false);
  const body = r.output;
  return r.exitCode === EXIT_OK && body && typeof body.name === "string" ? body.name : void 0;
}
async function cmdLogin(deps, flags) {
  const name = flagString(flags, "profile") ?? "default";
  const baseUrl = (flagString(flags, "base-url") ?? baseUrlFrom(deps.env)).replace(/\/+$/, "");
  if (flags["api-key"]) {
    const apiKey = (await deps.readStdin()).trim();
    if (!apiKey) return { exitCode: EXIT_USAGE, output: { error: "Pipe the API key on stdin: pilot-status login --api-key < key.txt" } };
    const cfg = { baseUrl, apiKey, fetchImpl: createCliFetch({ base: deps.fetchImpl, env: deps.env }) };
    const check = await runRaw("GET", "/v1/workspace", void 0, cfg, false);
    if (check.exitCode !== EXIT_OK) return { exitCode: EXIT_AUTH, output: { error: "The API key was refused", details: check.output } };
    const ws = check.output?.name;
    deps.store.putProfile(name, { kind: "api_key", baseUrl, apiKey, workspaceName: ws }, true);
    return { exitCode: EXIT_OK, output: { profile: name, kind: "api_key", workspace: ws ?? null, storage: deps.store.backendName } };
  }
  const previous = deps.store.getProfile(name);
  const reuseClient = previous?.kind === "oauth" && previous.baseUrl === baseUrl ? previous.clientId : void 0;
  try {
    const tokens = await login(
      { baseUrl, clientId: reuseClient, noBrowser: flags["no-browser"] === true },
      { ...deps, fetchImpl: deps.fetchImpl }
    );
    const profile = { kind: "oauth", baseUrl, ...tokens };
    const ws = await workspaceName({ baseUrl, bearer: tokens.accessToken, fetchImpl: createCliFetch({ base: deps.fetchImpl, env: deps.env }) });
    deps.store.putProfile(name, { ...profile, workspaceName: ws }, true);
    return { exitCode: EXIT_OK, output: { profile: name, kind: "oauth", workspace: ws ?? null, scope: tokens.scope, storage: deps.store.backendName } };
  } catch (err) {
    if (err instanceof OAuthError) return { exitCode: EXIT_AUTH, output: { error: err.message, code: err.code } };
    throw err;
  }
}
async function cmdLogout(deps, flags) {
  const name = profileName(deps.store, flagString(flags, "profile"), deps.env);
  const profile = name ? deps.store.getProfile(name) : void 0;
  if (!name || !profile) return { exitCode: EXIT_USAGE, output: { error: "No such profile" } };
  let revoked = false;
  if (profile.kind === "oauth") {
    revoked = await revokeToken(await discover(profile.baseUrl, deps.fetchImpl), profile.refreshToken, deps.fetchImpl);
  }
  deps.store.removeProfile(name);
  return {
    exitCode: EXIT_OK,
    output: {
      profile: name,
      removed: true,
      revoked,
      note: profile.kind === "oauth" ? "An access token already issued stays valid for at most 1 hour." : "Revoke the API key in the dashboard if it leaked."
    }
  };
}
function cmdProfiles(deps) {
  const file = deps.store.load();
  return {
    exitCode: EXIT_OK,
    output: {
      default: file.defaultProfile ?? null,
      storage: deps.store.backendName,
      envApiKey: Boolean(deps.env.PILOT_STATUS_API_KEY?.trim()),
      profiles: Object.entries(file.profiles).map(([name, p]) => ({ name, kind: p.kind, workspace: p.workspaceName ?? null, baseUrl: p.baseUrl }))
    }
  };
}
function cmdUse(deps, name) {
  const file = deps.store.load();
  if (!name || !file.profiles[name]) return { exitCode: EXIT_USAGE, output: { error: `No profile "${name ?? ""}"`, profiles: Object.keys(file.profiles) } };
  file.defaultProfile = name;
  deps.store.save(file);
  return { exitCode: EXIT_OK, output: { default: name } };
}
function summary(entry) {
  const firstSentence = entry.tool.description.split(/(?<=\.)\s/)[0];
  return {
    name: entry.name,
    group: entry.group,
    readOnly: Boolean(entry.tool.annotations.readOnlyHint),
    needsConfirmation: entry.gated,
    confirmReason: entry.confirmReason,
    summary: firstSentence
  };
}
function describeTool(entry) {
  const shape = { ...entry.tool.inputSchema };
  delete shape.confirm_token;
  return {
    ...summary(entry),
    description: entry.tool.description,
    arguments: zodToJsonSchema(external_exports.object(shape), { $refStrategy: "none" })
  };
}
async function runCli(argv, deps) {
  const { positionals, flags } = parseArgv(argv);
  const pretty = flags.pretty === true;
  const [command, ...rest] = positionals;
  const catalog = buildCatalog();
  const session = new Session(deps.store, deps.lockDir, deps.env, deps.fetchImpl);
  let result;
  try {
    switch (command) {
      case void 0:
      case "help":
        deps.out(HELP);
        return command === "help" || flags.help === true ? EXIT_OK : EXIT_USAGE;
      case "version":
        deps.out(CLI_VERSION);
        return EXIT_OK;
      case "login":
        result = await cmdLogin(deps, flags);
        break;
      case "logout":
        result = await cmdLogout(deps, flags);
        break;
      case "profiles":
      case "workspaces":
        result = cmdProfiles(deps);
        break;
      case "use":
        result = cmdUse(deps, rest[0]);
        break;
      case "whoami": {
        const cfg = await clientConfig(deps, session, flags);
        result = await runRaw("GET", "/v1/workspace", void 0, cfg, false);
        break;
      }
      case "tools": {
        const group = flagString(flags, "group");
        const list = catalog.filter((e) => !group || e.group === group);
        result = list.length ? { exitCode: EXIT_OK, output: list.map(summary) } : { exitCode: EXIT_USAGE, output: { error: `No group "${group}"`, groups: [...new Set(catalog.map((e) => e.group))] } };
        break;
      }
      case "describe": {
        const entry = rest[0] ? findTool(catalog, rest[0]) : void 0;
        result = entry ? { exitCode: EXIT_OK, output: describeTool(entry) } : { exitCode: EXIT_USAGE, output: { error: `Unknown tool "${rest[0] ?? ""}". See \`pilot-status tools\`.` } };
        break;
      }
      case "run": {
        const entry = rest[0] ? findTool(catalog, rest[0]) : void 0;
        if (!entry) {
          result = { exitCode: EXIT_USAGE, output: { error: `Unknown tool "${rest[0] ?? ""}". See \`pilot-status tools\`.` } };
          break;
        }
        const json = await readJsonFlag(flagString(flags, "json"), deps);
        if (!json.ok) {
          result = { exitCode: EXIT_USAGE, output: { error: json.error } };
          break;
        }
        const args = json.value ?? {};
        if (typeof args !== "object" || Array.isArray(args)) {
          result = { exitCode: EXIT_USAGE, output: { error: "--json must be a JSON object" } };
          break;
        }
        const cfg = await clientConfig(deps, session, flags);
        result = await runTool(entry, args, cfg, flags.yes === true, deps.env.PILOT_STATUS_ALLOW_SEND === "1");
        break;
      }
      case "api": {
        const [method, path2] = rest;
        if (!method || !path2) {
          result = { exitCode: EXIT_USAGE, output: { error: "Usage: pilot-status api <METHOD> </v1/path> [--json ...]" } };
          break;
        }
        const json = await readJsonFlag(flagString(flags, "json"), deps);
        if (!json.ok) {
          result = { exitCode: EXIT_USAGE, output: { error: json.error } };
          break;
        }
        const cfg = await clientConfig(deps, session, flags);
        result = await runRaw(method, path2, json.value, cfg, flags.yes === true);
        break;
      }
      default:
        result = { exitCode: EXIT_USAGE, output: { error: `Unknown command "${command}". Run \`pilot-status help\`.` } };
    }
  } catch (err) {
    result = err instanceof AuthRequiredError ? { exitCode: EXIT_AUTH, output: { error: err.message } } : { exitCode: EXIT_ERROR, output: { error: err instanceof Error ? err.message : String(err) } };
  }
  print(deps, result.output, pretty);
  return result.exitCode;
}

// src/main.ts
function openBrowser(url) {
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  if (process.platform === "linux" && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) return false;
  try {
    spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => void 0).unref();
    return true;
  } catch {
    return false;
  }
}
async function readStdin() {
  if (process.stdin.isTTY) return "";
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}
function askPaste() {
  if (!process.stdin.isTTY) return Promise.resolve(null);
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  return new Promise((resolve) => rl.question("> ", (line) => (rl.close(), resolve(line))));
}
var code = await runCli(process.argv.slice(2), {
  env: process.env,
  store: new CredentialStore(selectBackend()),
  lockDir: configDir(),
  fetchImpl: fetch,
  readStdin,
  askPaste,
  openBrowser,
  say: (line) => process.stderr.write(`${line}
`),
  out: (text) => process.stdout.write(`${text}
`)
});
process.exitCode = code;
