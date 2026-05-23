const Image = require("@11ty/eleventy-img");
const path = require("path");

async function imageShortcode(src, alt, sizes = "100vw", classes = "", loading = "lazy", fetchpriority = "auto", width, height) {
  // If the src is an SVG, don't optimize it, just return a regular img tag
  if (src.endsWith('.svg')) {
    let attrs = `src="${src.replace('src/', '/')}" alt="${alt}" loading="${loading}" decoding="async" class="${classes}"`;
    if (width) attrs += ` width="${width}"`;
    if (height) attrs += ` height="${height}"`;
    if (fetchpriority !== "auto") attrs += ` fetchpriority="${fetchpriority}"`;
    return `<img ${attrs}>`;
  }

  let metadata = await Image(src, {
    widths: [400, 800, "auto"],
    formats: ["avif", "webp", "jpeg"],
    urlPath: "/optimized/",
    outputDir: "./_site/optimized/",
    filenameFormat: function (id, src, width, format, options) {
      const extension = path.extname(src);
      const name = path.basename(src, extension);
      return `${name}-${width}w.${format}`;
    }
  });

  let imageAttributes = {
    alt,
    sizes,
    loading,
    decoding: "async",
    class: classes
  };
  if (width) imageAttributes.width = width;
  if (height) imageAttributes.height = height;
  if (fetchpriority !== "auto") imageAttributes.fetchpriority = fetchpriority;

  return Image.generateHTML(metadata, imageAttributes);
}

module.exports = function(eleventyConfig) {
  eleventyConfig.addNunjucksAsyncShortcode("image", imageShortcode);

  eleventyConfig.addPassthroughCopy("src/images");
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy("src/fonts");
  eleventyConfig.addPassthroughCopy({"src/gallery": "gallery"});
  eleventyConfig.addPassthroughCopy("CNAME");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("sitemap.xml");

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      layouts: "_layouts"
    },
    templateFormats: ["html", "njk", "md"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk"
  };
};
