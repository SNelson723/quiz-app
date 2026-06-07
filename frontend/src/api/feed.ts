import api from "./client"
import type { FeedItem } from "../types"

export const getFeed = (limit = 20) => api.get<FeedItem[]>("/feed", { params: { limit } })
