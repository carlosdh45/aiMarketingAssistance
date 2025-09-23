// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@pinia/nuxt', '@vueuse/nuxt'],
  app: {
    head: {
      title: 'AI Marketing Assistant — Software that feels futuristic',
      meta: [
        { name: 'description', content: 'AI that plans, creates, and schedules content for SMEs. Marketing on autopilot.' }
      ],
      link: [{ rel: 'icon', href: '/favicon.ico' }],
    },
  },
  runtimeConfig: {
    supabaseServiceRole: '', // server-only
    public: {
      supabaseUrl: '',
      supabaseAnonKey: '',
      siteUrl: '',
    }
  }
})
