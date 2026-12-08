const zlib = require("zlib");
const crypto = require("crypto");

exports.compressAndETagJson = (req, res, next) => {
  try {
    const originalJson = res.json.bind(res);

    res.json = (body) => {
      try {
        if (res.headersSent) return originalJson(body);

        const jsonString = JSON.stringify(body);
        const byteLength = Buffer.byteLength(jsonString, "utf8");

        if (req.method === "GET" && res.statusCode === 200) {
          const etag = `"${crypto.createHash("md5").update(jsonString).digest("hex")}"`;
          res.setHeader("ETag", etag);
          if (req.headers["if-none-match"] === etag) {
            res.status(304).end();
            return res;
          }
        }

        const acceptEncoding = String(req.headers["accept-encoding"] || "");
        if (byteLength > 1024 && acceptEncoding.includes("gzip")) {
          const compressed = zlib.gzipSync(Buffer.from(jsonString, "utf8"));
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Content-Encoding", "gzip");
          res.setHeader("Vary", "Accept-Encoding");
          res.send(compressed);
          return res;
        }

        return originalJson(body);
      } catch (innerErr) {
        return originalJson(body);
      }
    };

    next();
  } catch (err) {
    next();
  }
};

