/**
 * =====================================================================
 *  OUR FOREVER BEGINS WITH YOU — EDITABLE WEBSITE CONFIGURATION
 * =====================================================================
 *  Edit ANY text, date, name, photo path, video path, or caption here.
 *  You can also click the small ✨ "Customize" button inside the website
 *  to preview your photos/videos, edit all text live, and download an
 *  updated copy of this file.
 *
 *  PHOTO TIPS:
 *  - Place your real photos inside:  assets/photos/
 *  - Place your real videos inside:  assets/videos/
 *  - Place your song (MP3/WAV) in:   assets/audio/our-song.mp3
 *  - Setting `src: ""` shows an elegant placeholder frame until you add
 *    your real photo or video (no fake couples, no broken image icons).
 *  - Adjust `objectPosition` (e.g. "center 20%" or "50% 30%") so your
 *    faces are always framed perfectly.
 * =====================================================================
 */

window.SITE_CONFIG = {
  meta: {
    siteTitle: "Our Forever Begins With You ❤️💍",
    yourName: "[Your Name]",
    herName: "[Her Name]",
    coupleNames: "[Your Name] & [Her Name]",
    // ISO date string for the New Year 2027 countdown (local midnight Jan 1, 2027)
    targetDate: "2027-01-01T00:00:00",
    passedMessage: "Our Forever Countdown Has Just Begun ❤️",
  },

  loader: {
    message: "Creating a little universe just for you...",
    subtext: "Please turn your sound on for the full experience",
  },

  hero: {
    eyebrow: "A Cinematic New Year Surprise • 2027",
    title: "Happy New Year 2027, My Love ❤️",
    subtitle: "Another year begins... and my heart still chooses you, every single day.",
    buttonText: "Open Your Surprise 💌",
    // Upload your favorite couple photo to assets/photos/hero.jpg and set src below
    photo: {
      src: "",
      suggestedPath: "assets/photos/hero.jpg",
      caption: "Us — my favorite place to be",
      alt: "Couple portrait placeholder — upload your photo",
      objectPosition: "center 25%",
    },
  },

  countdown: {
    eyebrow: "Counting Every Heartbeat",
    title: "Until Our 2027 Begins",
    subtitle: "Every second brings me closer to another year of loving you.",
    completedTitle: "Our Forever Countdown Has Just Begun ❤️",
    completedSubtitle: "Happy New Year 2027, my love. Here is to every tomorrow we will share.",
    note: "Target date: January 1, 2027 • Editable in js/config.js",
  },

  timeline: {
    eyebrow: "Chapter By Chapter",
    title: "Our Love Story",
    subtitle: "Every moment with you is a frame from the most beautiful movie I could ever live.",
    milestones: [
      {
        id: "moments",
        tag: "Chapter I",
        title: "Our Beautiful Moments",
        date: "[Add Date]",
        description: "Write about the day you first met or a favorite moment that changed everything. Every detail is editable in the Customize studio.",
        photo: {
          src: "",
          suggestedPath: "assets/photos/story-1.jpg",
          alt: "Our beautiful moments photo placeholder",
          objectPosition: "center 25%",
        },
      },
      {
        id: "smiles",
        tag: "Chapter II",
        title: "Our Smiles",
        date: "[Add Date]",
        description: "Add the memory of your favorite laugh together, a spontaneous trip, or the smile that still steals your breath every single time.",
        photo: {
          src: "",
          suggestedPath: "assets/photos/story-2.jpg",
          alt: "Our smiles photo placeholder",
          objectPosition: "center 25%",
        },
      },
      {
        id: "memories",
        tag: "Chapter III",
        title: "Our Memories",
        date: "[Add Date]",
        description: "Describe the quiet evenings, late-night talks, celebrations, or small rituals that made you fall even deeper in love.",
        photo: {
          src: "",
          suggestedPath: "assets/photos/story-3.jpg",
          alt: "Our memories photo placeholder",
          objectPosition: "center 25%",
        },
      },
      {
        id: "love",
        tag: "Chapter IV",
        title: "Our Love",
        date: "[Add Date]",
        description: "Share what her love feels like — the peace, the warmth, the strength, and the certainty that she is your home.",
        photo: {
          src: "",
          suggestedPath: "assets/photos/story-4.jpg",
          alt: "Our love photo placeholder",
          objectPosition: "center 25%",
        },
      },
      {
        id: "dreams",
        tag: "Chapter V",
        title: "Our Dreams",
        date: "2027 & Forever",
        description: "Write about the future you are building together — the adventures ahead, your home, your marriage, and a lifetime of choosing each other.",
        photo: {
          src: "",
          suggestedPath: "assets/photos/story-5.jpg",
          alt: "Our dreams photo placeholder",
          objectPosition: "center 25%",
        },
      },
    ],
  },

  letter: {
    eyebrow: "Sealed With All My Heart",
    title: "A Letter For You",
    hint: "Click the golden wax seal to open your letter",
    salutation: "My love, ❤️",
    paragraphs: [
      "As we welcome 2027, I want you to know something from the deepest part of my heart.",
      "You are not just my girlfriend. You are my best friend, my happiness, my peace, my favorite person, and the one I dream of spending my entire life with.",
      "Every New Year, I wish for many things, but my biggest wish is always you.",
      "I am waiting for the beautiful day when I can hold your hand, look into your eyes, and call you my wife.",
      "I dream about our marriage, our home, our little moments, our laughter, and a lifetime of memories together.",
      "I don't just want to love you for a year. I want to love you through every year, every season, every challenge, and every beautiful moment life gives us.",
      "You are my today, my tomorrow, and my forever.",
      "Happy New Year, my future wife.",
    ],
    closing: "I LOVE YOU SO MUCH. ❤️💍",
    signature: "Forever yours, [Your Name]",
  },

  futureWife: {
    eyebrow: "A Promise Written In Gold",
    title: "To My Girlfriend Today, My Wife Tomorrow 💍",
    paragraphs: [
      "One day, I won't have to wish for another year with you. I'll wake up beside you, hold your hand, and call you my wife.",
      "Until that beautiful day comes, I'll keep loving you, choosing you, and waiting for our forever.",
    ],
    badge: "Future Mrs. [Last Name]",
    note: "Always & Forever",
  },

  gallery: {
    eyebrow: "Captured Forever",
    title: "Photo & Video Memories",
    subtitle: "Tap any Polaroid to reveal a shower of hearts or open it in full screen.",
    photos: [
      {
        id: "photo-1",
        src: "",
        suggestedPath: "assets/photos/memory-1.jpg",
        caption: "[Add caption for Memory 1]",
        date: "[Add Date]",
        objectPosition: "center 20%",
      },
      {
        id: "photo-2",
        src: "",
        suggestedPath: "assets/photos/memory-2.jpg",
        caption: "[Add caption for Memory 2]",
        date: "[Add Date]",
        objectPosition: "center 20%",
      },
      {
        id: "photo-3",
        src: "",
        suggestedPath: "assets/photos/memory-3.jpg",
        caption: "[Add caption for Memory 3]",
        date: "[Add Date]",
        objectPosition: "center 20%",
      },
      {
        id: "photo-4",
        src: "",
        suggestedPath: "assets/photos/memory-4.jpg",
        caption: "[Add caption for Memory 4]",
        date: "[Add Date]",
        objectPosition: "center 20%",
      },
      {
        id: "photo-5",
        src: "",
        suggestedPath: "assets/photos/memory-5.jpg",
        caption: "[Add caption for Memory 5]",
        date: "[Add Date]",
        objectPosition: "center 20%",
      },
      {
        id: "photo-6",
        src: "",
        suggestedPath: "assets/photos/memory-6.jpg",
        caption: "[Add caption for Memory 6]",
        date: "[Add Date]",
        objectPosition: "center 20%",
      },
    ],
    videos: [
      {
        id: "video-1",
        src: "",
        poster: "",
        suggestedPath: "assets/videos/memory-1.mp4",
        title: "[Video Memory 1]",
        caption: "Add a favorite short clip of the two of you laughing or celebrating.",
        date: "[Add Date]",
      },
      {
        id: "video-2",
        src: "",
        poster: "",
        suggestedPath: "assets/videos/memory-2.mp4",
        title: "[Video Memory 2]",
        caption: "Add a special video message, travel clip, or anniversary moment.",
        date: "[Add Date]",
      },
    ],
  },

  music: {
    caption: "Every love story has a song... and this one is ours 🎵",
    defaultTrackName: "Midnight Piano Serenade (Built-in)",
    // Put your MP3/WAV at assets/audio/our-song.mp3 and set src below (or upload in the player!)
    src: "",
    suggestedPath: "assets/audio/our-song.mp3",
    volume: 0.65,
  },

  fireworks: {
    eyebrow: "Welcome To Our New Chapter",
    year: "2027",
    title: "Cheers To A Lifetime Of Us",
    subtitle: "May every sky we look up at glow as brightly as the love we share.",
    buttonText: "Launch More Fireworks ✨",
  },

  finalSurprise: {
    eyebrow: "From The Depth Of My Soul",
    lines: [
      "If I could make one wish for 2027...",
      "It would be to marry you someday,",
      "hold your hand forever,",
      "and build a beautiful life with you.",
      "",
      "You are my girlfriend,",
      "my best friend,",
      "my future wife,",
      "and my everything.",
      "",
      "I choose you.",
      "Today.",
      "Tomorrow.",
      "Every lifetime.",
    ],
    closing: "Forever Yours. ❤️💍",
    buttonText: "One Last Promise ❤️",
    revealTitle: "Will you be my forever? 💍❤️",
    revealSubtitle: "No matter how many years come and go, my answer will always be you.",
    yesButtonText: "Yes, Forever ❤️",
    yesMessage: "You just made me the happiest person in every universe. Here is to our forever, my future wife. ❤️💍",
  },
};
