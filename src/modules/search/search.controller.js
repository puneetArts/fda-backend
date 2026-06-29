import * as searchService from "./search.service.js";
import { sendSuccess, sendError } from "../../utils/response.js";

const search = async (req, res, next) => {
  try {
    const { q, page = 1 } = req.query;
    if (!q) return sendError(res, 400, "Search query (q) is required.");

    const results = await searchService.searchRestaurants(req.query);
    sendSuccess(res, 200, "Search results fetched.", { total: results.length, page: parseInt(page), results });
  } catch (err) { next(err); }
};

export { search };
