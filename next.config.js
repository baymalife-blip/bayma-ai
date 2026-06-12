/** @type {import('next').NextConfig} */
const nextConfig = {
  // Бизнес-логика читает/пишет файлы (projects/, uploads/, users.json) во время выполнения,
  // поэтому все route-хендлеры работают в Node-рантайме и не кэшируются.
  reactStrictMode: true,
};

module.exports = nextConfig;
