import { Context, Effect, Stream } from "effect"
import { LLMClient, type Interface } from "./client"
import type { LLMEvent, LLMResponse } from "../schema"
import { LLMError, LLMRequest, Model } from "../schema"

export type TaskType = "code-gen" | "code-review" | "debug" | "search" | "chat" | "plan"

export interface TaskRoute {
  readonly primary: string
  readonly fallback?: ReadonlyArray<string>
  readonly type: TaskType
}

export class NoRouteForTask {
  readonly _tag = "NoRouteForTask"
  constructor(readonly type: string) {}
}

export class AllFallbacksExhausted {
  readonly _tag = "AllFallbacksExhausted"
  constructor(
    readonly type: string,
    readonly primary: string,
    readonly fallbacks: ReadonlyArray<string>,
  ) {}
}

export type RouteError = NoRouteForTask | AllFallbacksExhausted

export class TaskRouter {
  private routes: Map<TaskType, TaskRoute>

  constructor(
    config: Record<string, TaskRoute>,
    private resolveModel: (key: string) => Effect.Effect<Model, LLMError>,
    private client: Interface = LLMClient,
  ) {
    this.routes = new Map(Object.entries(config).map(([key, route]) => [key as TaskType, route]))
  }

  getRoute(type: TaskType): TaskRoute {
    const route = this.routes.get(type)
    if (!route) throw new Error(`No route configured for task type: ${type}`)
    return route
  }

  route(type: TaskType): Effect.Effect<Interface, RouteError> {
    const route = this.routes.get(type)
    if (!route) return Effect.fail(new NoRouteForTask(type))

    const modelKeys = [route.primary, ...(route.fallback ?? [])]

    const wrapped: Interface = {
      prepare: (request) =>
        this.resolveModel(route.primary).pipe(
          Effect.flatMap((model) => this.client.prepare(overrideModel(request, model))),
        ),
      stream: (request) => this.tryModels(request, modelKeys),
      generate: (request) => this.tryModelsGenerate(request, modelKeys),
    }

    return Effect.succeed(wrapped)
  }

  private tryModels(
    request: LLMRequest,
    remaining: ReadonlyArray<string>,
  ): Stream.Stream<LLMEvent, LLMError> {
    const [key, ...rest] = remaining

    const attempt = Stream.unwrap(
      this.resolveModel(key).pipe(
        Effect.map((model) => this.client.stream(overrideModel(request, model))),
      ),
    )

    if (rest.length === 0) return attempt

    return attempt.pipe(
      Stream.catchAll((error) => {
        if (!error.retryable) return Stream.fail(error)
        return this.tryModels(request, rest)
      }),
    )
  }

  private tryModelsGenerate(
    request: LLMRequest,
    remaining: ReadonlyArray<string>,
  ): Effect.Effect<LLMResponse, LLMError> {
    const [key, ...rest] = remaining

    const attempt = this.resolveModel(key).pipe(
      Effect.flatMap((model) => this.client.generate(overrideModel(request, model))),
    )

    if (rest.length === 0) return attempt

    return attempt.pipe(
      Effect.catchAll((error) => {
        if (!error.retryable) return Effect.fail(error)
        return this.tryModelsGenerate(request, rest)
      }),
    )
  }
}

const overrideModel = (request: LLMRequest, model: Model): LLMRequest =>
  LLMRequest.update(request, { model })

export namespace TaskRouter {
  export type Type = TaskType
  export type Route = TaskRoute
}

export class TaskRouterTag extends Context.Tag("@opencode/TaskRouter")<
  TaskRouterTag,
  { readonly router: TaskRouter }
>() {}