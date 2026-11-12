import {
  ChatTicketRequest,
  ChatTicketResponse,
  StreamTokenRequest,
  StreamTokenResponse,
} from "@/types/chat.types";
import { GetStreamsResponse, Stream } from "@/types/streams.types";
import { BASE_PATHS } from "@/utilities";

import { baseSlice } from "./apiSlice";

function asStreamList(value: unknown): Stream[] {
  return Array.isArray(value) ? (value as Stream[]) : [];
}

function isLiveStream(stream: Stream): boolean {
  const { status } = stream as unknown as { status?: unknown };
  if (typeof status === "string") return status.toLowerCase() === "live";
  return !stream.ended_at;
}

/**
 * Accepts `{ live, recent }`, a `{ data: {...} }` wrapper, `{ streams }`, or a
 * bare array, so a live stream is never dropped because of response shape.
 */
function normalizeStreamsResponse(raw: unknown): GetStreamsResponse {
  if (Array.isArray(raw)) {
    const all = raw as Stream[];
    return {
      live: all.filter(isLiveStream),
      recent: all.filter((s) => !isLiveStream(s)),
    };
  }
  if (!raw || typeof raw !== "object") return { live: [], recent: [] };
  const o = raw as Record<string, unknown>;
  if (o.data && typeof o.data === "object") {
    return normalizeStreamsResponse(o.data);
  }
  if ("live" in o || "recent" in o) {
    return { live: asStreamList(o.live), recent: asStreamList(o.recent) };
  }
  if (Array.isArray(o.streams)) return normalizeStreamsResponse(o.streams);
  return { live: [], recent: [] };
}

export const streamsApi = baseSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getStreams: builder.query<GetStreamsResponse, void>({
      query: () => ({
        url: `${BASE_PATHS.STREAMS_SERVICE}`,
        method: "GET",
      }),
      transformResponse: (raw: unknown) => normalizeStreamsResponse(raw),
      /** Live status changes often; never serve a stale list. */
      keepUnusedDataFor: 0,
    }),
    getStream: builder.query<Stream, string>({
      query: (streamId) => ({
        url: `${BASE_PATHS.STREAMS_SERVICE}/${streamId}`,
        method: "GET",
      }),
    }),
    /** Fan LiveKit join token — public endpoint, returns chat endpoints too. */
    createStreamToken: builder.mutation<
      StreamTokenResponse,
      StreamTokenRequest
    >({
      query: ({ stream_id: streamId, ...body }) => ({
        url: `${BASE_PATHS.STREAMS_SERVICE}/${streamId}/token`,
        method: "POST",
        body,
      }),
    }),
    /** Exchange the long-lived JWT for a single-use ~30s WS ticket. */
    createChatTicket: builder.mutation<ChatTicketResponse, ChatTicketRequest>({
      query: ({ ticket_url: ticketUrl, ...body }) => ({
        url: ticketUrl ?? `${BASE_PATHS.CHAT_SERVICE}/ws/ticket`,
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useGetStreamsQuery,
  useGetStreamQuery,
  useCreateStreamTokenMutation,
  useCreateChatTicketMutation,
} = streamsApi;
