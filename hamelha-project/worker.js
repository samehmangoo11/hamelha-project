export default {
  async fetch(request) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json;charset=UTF-8"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get("url");

    if (!targetUrl) {
      return new Response(JSON.stringify({ error: "الرابط مطلوب." }), { status: 400, headers: corsHeaders });
    }

    // فلتر منع الفيديوهات والمواقع المخلة
    const blockedTerms = ["porn", "xxx", "sex", "adult", "nsfw", "xnxx", "xvideos", "pornhub", "erotic"];
    const lowerUrl = targetUrl.toLowerCase();
    if (blockedTerms.some(term => lowerUrl.includes(term))) {
      return new Response(JSON.stringify({ error: "هذا الرابط محظور لعدم توافقه مع سياسة منع المحتوى المخل." }), { status: 403, headers: corsHeaders });
    }

    try {
      const pageRes = await fetch(targetUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
        }
      });

      const html = await pageRes.text();
      const links = [];

      const hdMatch = html.match(/"playable_url_quality_hd":"([^"]+)"/) || html.match(/"browser_native_hd_url":"([^"]+)"/);
      const sdMatch = html.match(/"playable_url":"([^"]+)"/) || html.match(/"browser_native_sd_url":"([^"]+)"/);
      const ogVideoMatch = html.match(/<meta property="og:video" content="([^"]+)"/);
      const thumbMatch = html.match(/<meta property="og:image" content="([^"]+)"/);
      const titleMatch = html.match(/<title>([^<]+)<\/title>/);

      const cleanUrl = (raw) => raw.replace(/\\u0025/g, "%").replace(/\\\//g, "/").replace(/&amp;/g, "&");

      if (hdMatch && hdMatch[1]) links.push({ quality: "HD مباشر", url: cleanUrl(hdMatch[1]) });
      if (sdMatch && sdMatch[1]) links.push({ quality: "SD مباشر", url: cleanUrl(sdMatch[1]) });
      if (links.length === 0 && ogVideoMatch && ogVideoMatch[1]) links.push({ quality: "MP4 مباشر", url: cleanUrl(ogVideoMatch[1]) });

      if (links.length === 0) {
        return new Response(JSON.stringify({
          error: "لم يتم العثور على رابط مباشر. تأكد أن الفيديو عام وليس خاصاً أو محمياً."
        }), { status: 404, headers: corsHeaders });
      }

      return new Response(JSON.stringify({
        title: titleMatch ? titleMatch[1] : "فيديو جاهز للتحميل",
        thumbnail: thumbMatch ? cleanUrl(thumbMatch[1]) : "",
        links
      }), { status: 200, headers: corsHeaders });

    } catch (err) {
      return new Response(JSON.stringify({ error: "تعذر الوصول إلى الرابط المصدر." }), { status: 500, headers: corsHeaders });
    }
  }
};