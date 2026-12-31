/**
 * =====================================================================
 *  DYRONIX — MULTI-OCCASION PERSONALIZED WEBSITE GENERATOR
 *  Supports: New Year, Birthday, Anniversary, Valentine's Day,
 *  Girlfriend/Boyfriend Love, Future Wife/Husband, Best Friend,
 *  Wedding, Proposal, Friendship Day, and Custom Special Occasion.
 * =====================================================================
 */

function pickVariant(variants, seed = 0) {
  if (!Array.isArray(variants) || variants.length === 0) return "";
  const idx = Math.abs(Number(seed) || 0) % variants.length;
  return variants[idx];
}

function normalizeOccasion(occasionRaw) {
  const s = String(occasionRaw || "New Year Surprise").toLowerCase();
  if (s.includes("birthday")) return "birthday";
  if (s.includes("anniversary")) return "anniversary";
  if (s.includes("valentine")) return "valentine";
  if (s.includes("future wife") || s.includes("future husband")) return "future_spouse";
  if (s.includes("girlfriend") || s.includes("boyfriend")) return "partner_love";
  if (s.includes("best friend") || s.includes("bestie")) return "best_friend";
  if (s.includes("wedding")) return "wedding";
  if (s.includes("proposal")) return "proposal";
  if (s.includes("friendship")) return "friendship_day";
  if (s.includes("custom")) return "custom";
  return "new_year";
}

function normalizeRelationship(rel) {
  const lower = String(rel || "Girlfriend").trim().toLowerCase();
  if (lower === "bestie" || lower === "best friend") return "bestie";
  if (lower === "future wife" || lower === "future husband") return "future_spouse";
  if (lower === "wife" || lower === "husband") return "spouse";
  if (lower === "crush" || lower === "someone special") return "crush";
  return "partner";
}

function buildPersonalizedConfig(formData, media = {}, variationSeed = 0) {
  const yourName = String(formData.yourName || "Me").trim();
  const lovedOneName = String(formData.lovedOneName || "You").trim();
  const occasionRaw = String(formData.occasion || "New Year Surprise").trim();
  const customOccasion = String(formData.customOccasion || "").trim();
  const occasionLabel =
    normalizeOccasion(occasionRaw) === "custom" && customOccasion ? customOccasion : occasionRaw;
  const occ = normalizeOccasion(occasionRaw);

  const relationshipRaw = String(formData.relationshipType || "Girlfriend").trim();
  const relGroup = normalizeRelationship(relationshipRaw);
  const year = String(formData.newYear || "2027").trim() || "2027";
  const nickname = String(formData.nickname || "").trim();
  const displayLoved = nickname || lovedOneName;
  const yourAge = String(formData.yourAge || "").trim();
  const lovedOneAge = String(formData.lovedOneAge || "").trim();
  const personalMessage = String(formData.personalMessage || "").trim();
  const specialMemories = String(formData.specialMemories || "").trim();
  const futureDreams = String(formData.futureDreams || "").trim();
  const marriagePromise = String(formData.marriagePromise || "").trim();
  const favoriteSong = String(formData.favoriteSong || "").trim();
  const websiteStyle = String(formData.websiteStyle || "Romantic").trim();

  const couplePhotos = Array.isArray(media.couplePhotos) ? media.couplePhotos : [];
  const memoryPhotos = Array.isArray(media.memoryPhotos) ? media.memoryPhotos : [];
  const videos = Array.isArray(media.videos) ? media.videos : [];
  const musicUrl = media.music?.url || "";
  const musicName = media.music?.originalName || favoriteSong || "Midnight Piano Serenade (Built-in)";

  const OCCASION_PRESETS = {
    new_year: {
      eyebrow: `A Personalized New Year Surprise • ${year}`,
      heroTitles: [
        `Happy New Year ${year}, ${displayLoved} ❤️`,
        `Stepping Into ${year} With You, ${displayLoved} 🎆`,
      ],
      heroSub: `Another year begins, ${lovedOneName}... and my heart still chooses you every single day.`,
      cdEyebrow: "Counting Every Heartbeat",
      cdTitle: `Until Our ${year} Begins`,
      cdCompletedTitle: `Happy New Year ${year}, ${displayLoved}! ❤️`,
      cdCompletedSub: `Here is to every tomorrow we will share in ${year} and beyond.`,
      fwkDisplay: year,
      fwkTitle: `Cheers To ${year} & Forever`,
      letterOpening: `As we welcome ${year}, I wanted to pour my heart into a little universe just for you, ${lovedOneName}.`,
      finalWish: `If I could make one wish for ${year}...`,
    },
    birthday: {
      eyebrow: `A Special Birthday Celebration • ${lovedOneAge ? `Turning ${lovedOneAge}` : "Just For You"} 🎂`,
      heroTitles: [
        `Happy Birthday, ${displayLoved}! 🎂❤️`,
        `Celebrating The Day You Were Born, ${displayLoved} ✨🎂`,
      ],
      heroSub: `The world became infinitely brighter the day you arrived, ${lovedOneName}. Here is to celebrating you today and always!`,
      cdEyebrow: "Celebrating Your Special Day",
      cdTitle: `To Your Brightest Year Yet`,
      cdCompletedTitle: `Happy Birthday, ${displayLoved}! 🎂🎉`,
      cdCompletedSub: `May this new chapter of your life overflow with joy, love, and every dream you hold dear.`,
      fwkDisplay: lovedOneAge || "HBD",
      fwkTitle: `Make A Wish, ${displayLoved}! 🎂✨`,
      letterOpening: `Happy Birthday, ${lovedOneName}! Today is all about celebrating the light, warmth, and magic you bring into my life.`,
      finalWish: `On your birthday, my only wish for you is...`,
    },
    anniversary: {
      eyebrow: `Celebrating Our Love Story • Anniversary 💍`,
      heroTitles: [
        `Happy Anniversary, ${displayLoved} 💍❤️`,
        `Another Beautiful Year Of Us, ${displayLoved} 🥂`,
      ],
      heroSub: `Every year beside you, ${lovedOneName}, proves that our love story is my favorite adventure of all time.`,
      cdEyebrow: "Time Measured In Love",
      cdTitle: `Celebrating Our Journey Together`,
      cdCompletedTitle: `Happy Anniversary, ${displayLoved}! ❤️💍`,
      cdCompletedSub: `Thank you for every laugh, every embrace, and every memory we have built together.`,
      fwkDisplay: "US ❤️",
      fwkTitle: `Cheers To Many More Years Together`,
      letterOpening: `Happy Anniversary, ${lovedOneName}. Looking back at our journey together fills my heart with endless gratitude.`,
      finalWish: `As we celebrate another year together...`,
    },
    valentine: {
      eyebrow: `Happy Valentine's Day • Written From My Heart 💘`,
      heroTitles: [
        `Happy Valentine's Day, ${displayLoved} 💘`,
        `You Will Always Be My Valentine, ${displayLoved} ❤️🌹`,
      ],
      heroSub: `Today and every single day, ${lovedOneName}, my heart belongs completely to you.`,
      cdEyebrow: "All My Love",
      cdTitle: `Forever My Valentine`,
      cdCompletedTitle: `Happy Valentine's Day, ${displayLoved}! 💘❤️`,
      cdCompletedSub: `Every love song, every rose, and every heartbeat reminds me of you.`,
      fwkDisplay: "💘",
      fwkTitle: `Love Glowing Across The Sky`,
      letterOpening: `Happy Valentine's Day, ${lovedOneName}. You are the poetry my heart never knew how to write.`,
      finalWish: `My Valentine wish for us...`,
    },
    partner_love: {
      eyebrow: `A Little Universe Of Love • Just For You ❤️`,
      heroTitles: [
        `To My Favorite Person, ${displayLoved} ❤️`,
        `I Love You Beyond Words, ${displayLoved} 💖`,
      ],
      heroSub: `No special calendar date needed — I just wanted to remind you how deeply you are loved, ${lovedOneName}.`,
      cdEyebrow: "Every Second With You",
      cdTitle: `Counting Moments Together`,
      cdCompletedTitle: `You Are My Forever, ${displayLoved} ❤️`,
      cdCompletedSub: `Every day with you feels like a gift I never want to take for granted.`,
      fwkDisplay: "LOVE",
      fwkTitle: `Lighting Up The Sky For You`,
      letterOpening: `I created this little space just to remind you how much you mean to me, ${lovedOneName}.`,
      finalWish: `If I could tell you one thing right now...`,
    },
    future_spouse: {
      eyebrow: `To My Forever Partner • Written In Gold 💍`,
      heroTitles: [
        `To My Future ${relationshipRaw === "Future Husband" ? "Husband" : "Wife"}, ${displayLoved} 💍❤️`,
        `Counting Down To Forever With You, ${displayLoved} 🥹💍`,
      ],
      heroSub: `Every day brings us closer to the moment I hold your hand and call you mine for life, ${lovedOneName}.`,
      cdEyebrow: "Until Forever Begins",
      cdTitle: `Our Forever Starts With You`,
      cdCompletedTitle: `My Heart Is Already Yours, ${displayLoved} 💍`,
      cdCompletedSub: `I cannot wait for our wedding day, our home, and a lifetime of waking up beside you.`,
      fwkDisplay: "💍",
      fwkTitle: `A Lifetime Of Promises`,
      letterOpening: `Dearest ${lovedOneName}, every dream I have about the future has your hand in mine.`,
      finalWish: `My promise for our forever...`,
    },
    best_friend: {
      eyebrow: `To My Best Friend • Forever Grateful 🫂✨`,
      heroTitles: [
        `To My Bestie For Life, ${displayLoved} 🫂💛`,
        `Thank You For Being My Person, ${displayLoved} ✨`,
      ],
      heroSub: `Life is louder, funnier, and infinitely brighter with you in my corner, ${lovedOneName}.`,
      cdEyebrow: "Unbreakable Bond",
      cdTitle: `Best Friends Forever`,
      cdCompletedTitle: `Cheers To Us, Bestie ${displayLoved}! 🥂🫂`,
      cdCompletedSub: `Through every high and low, thank you for always being my safe place.`,
      fwkDisplay: "BFF",
      fwkTitle: `Celebrating Our Friendship`,
      letterOpening: `Hey ${lovedOneName}, I wanted to make something special to remind you how lucky I am to call you my best friend.`,
      finalWish: `Here is my wish for our friendship...`,
    },
    wedding: {
      eyebrow: `Our Wedding Celebration • Happily Ever After 👰💍`,
      heroTitles: [
        `Our Forever Begins Today, ${displayLoved} 👰💍`,
        `To My Beloved On Our Wedding, ${displayLoved} ❤️`,
      ],
      heroSub: `Two hearts, one promise, and a lifetime of love waiting for us, ${lovedOneName}.`,
      cdEyebrow: "The Day Of A Lifetime",
      cdTitle: `Happily Ever After`,
      cdCompletedTitle: `Forever & Always, ${displayLoved}! 👰💍`,
      cdCompletedSub: `Today I marry my best friend, my soulmate, and my forever home.`,
      fwkDisplay: "💍",
      fwkTitle: `Cheers To The Bride & Groom`,
      letterOpening: `As we step into married life together, ${lovedOneName}, my heart is overflowing with love and gratitude.`,
      finalWish: `On our wedding day, I vow to you...`,
    },
    proposal: {
      eyebrow: `A Question From My Soul • Forever? 💍❤️`,
      heroTitles: [
        `${displayLoved}, I Have A Question For You... 💍❤️`,
        `Will You Spend Forever With Me, ${displayLoved}? 💍`,
      ],
      heroSub: `Every moment we have shared has led my heart right here, ${lovedOneName}.`,
      cdEyebrow: "The Most Important Moment",
      cdTitle: `A Forever Promise`,
      cdCompletedTitle: `Say Yes To Forever, ${displayLoved} 💍❤️`,
      cdCompletedSub: `You are my today, my tomorrow, and every lifetime I could ever wish for.`,
      fwkDisplay: "YES?",
      fwkTitle: `Written In The Stars For Us`,
      letterOpening: `Before you scroll to the end, ${lovedOneName}, read every word of what you mean to my soul.`,
      finalWish: `There is only one question left in my heart...`,
    },
    friendship_day: {
      eyebrow: `Happy Friendship Day • Pure Gold 🎉🫂`,
      heroTitles: [
        `Happy Friendship Day, ${displayLoved}! 🎉💛`,
        `Cheers To Our Crazy Beautiful Bond, ${displayLoved} 🥂`,
      ],
      heroSub: `Thank you for every inside joke, late-night talk, and unforgettable memory, ${lovedOneName}!`,
      cdEyebrow: "Friendship Forever",
      cdTitle: `Celebrating Real Friendship`,
      cdCompletedTitle: `Happy Friendship Day, ${displayLoved}! 🎉🫂`,
      cdCompletedSub: `No matter where life takes us, you will always have a best friend in me.`,
      fwkDisplay: "🎉",
      fwkTitle: `Cheers To Real Ones`,
      letterOpening: `Happy Friendship Day, ${lovedOneName}! Some friends come and go, but you are family.`,
      finalWish: `To many more years of friendship...`,
    },
    custom: {
      eyebrow: `${occasionLabel} • Crafted With Love ✨`,
      heroTitles: [
        `${occasionLabel} — For ${displayLoved} ✨❤️`,
        `A Special Surprise For ${displayLoved} ✨`,
      ],
      heroSub: personalMessage || `I created this little universe just for you, ${lovedOneName}, to celebrate ${occasionLabel}.`,
      cdEyebrow: "A Special Moment",
      cdTitle: occasionLabel,
      cdCompletedTitle: `${occasionLabel}, ${displayLoved}! ✨❤️`,
      cdCompletedSub: `May this moment stay in your heart forever.`,
      fwkDisplay: "✨",
      fwkTitle: `Celebrating ${occasionLabel}`,
      letterOpening: `I created this personalized surprise for ${occasionLabel}, especially for you, ${lovedOneName}.`,
      finalWish: `My heartfelt wish for you...`,
    },
  };

  const preset = OCCASION_PRESETS[occ] || OCCASION_PRESETS.new_year;
  const isFriendship = occ === "best_friend" || occ === "friendship_day" || relGroup === "bestie";
  const memSnippet = specialMemories || `Every late-night talk, shared laugh, and unforgettable moment with ${lovedOneName}.`;
  const dreamSnippet = futureDreams || `Building new adventures and making every upcoming day unforgettable together.`;

  const milestones = [
    {
      id: "moments",
      tag: "Chapter I",
      title: isFriendship ? "How Our Bond Started" : "Our Beautiful Beginning",
      date: "Chapter 1",
      description: `From the moment you walked into my life, ${lovedOneName}, everything felt brighter and warmer.`,
    },
    {
      id: "smiles",
      tag: "Chapter II",
      title: "Your Smile",
      date: "Every Day",
      description: `Your smile is still one of my favorite sights in the entire world, ${displayLoved}.`,
    },
    {
      id: "memories",
      tag: "Chapter III",
      title: "Special Memories",
      date: "Cherished",
      description: memSnippet,
    },
    {
      id: "love",
      tag: "Chapter IV",
      title: isFriendship ? "True Friendship" : "Deepest Love",
      date: "From The Heart",
      description: personalMessage || `Thank you for being my peace, my joy, and my favorite person, ${lovedOneName}.`,
    },
    {
      id: "dreams",
      tag: "Chapter V",
      title: "Our Future Dreams",
      date: `${year} & Beyond`,
      description: dreamSnippet,
    },
  ].map((m, idx) => {
    const photoObj = couplePhotos[idx + 1] || couplePhotos[0] || memoryPhotos[idx];
    return {
      ...m,
      photo: {
        src: photoObj ? photoObj.url : "",
        suggestedPath: "",
        alt: `${m.title} — ${yourName} & ${lovedOneName}`,
        objectPosition: "center 25%",
      },
    };
  });

  const letterParagraphs = [
    preset.letterOpening,
    personalMessage || `You mean more to me than words on a screen could ever capture, ${displayLoved}.`,
    specialMemories ? `I still treasure our memories: ${specialMemories}` : `Every moment we have shared is a memory I hold close to my heart.`,
    marriagePromise ? marriagePromise : null,
    futureDreams ? `My dream for us ahead: ${futureDreams}` : `Here is to many more chapters of laughter, warmth, and unforgettable moments together.`,
  ].filter(Boolean);

  const allPhotos = [...memoryPhotos, ...couplePhotos];
  const galleryPhotos =
    allPhotos.length > 0
      ? allPhotos.map((p, idx) => ({
          id: `photo-${idx + 1}`,
          src: p.url,
          suggestedPath: "",
          caption: idx === 0 ? `${yourName} & ${displayLoved} ❤️` : `Memory #${idx + 1} with ${displayLoved}`,
          date: occasionLabel,
          objectPosition: "center 20%",
        }))
      : [1, 2, 3, 4].map((n) => ({
          id: `photo-${n}`,
          src: "",
          suggestedPath: "",
          caption: `Memory ${n} — ${yourName} & ${displayLoved}`,
          date: occasionLabel,
          objectPosition: "center 20%",
        }));

  const galleryVideos =
    videos.length > 0
      ? videos.map((v, idx) => ({
          id: `video-${idx + 1}`,
          src: v.url,
          poster: "",
          suggestedPath: "",
          title: `Special Video Moment #${idx + 1}`,
          caption: `A cherished memory for ${displayLoved} ❤️`,
          date: occasionLabel,
        }))
      : [
          {
            id: "video-1",
            src: "",
            poster: "",
            suggestedPath: "",
            title: `Video Memory for ${displayLoved}`,
            caption: `Special moments captured forever.`,
            date: occasionLabel,
          },
        ];

  const heroPhotoObj = couplePhotos[0] || memoryPhotos[0] || null;

  return {
    meta: {
      siteTitle: `${occasionLabel} • ${yourName} & ${lovedOneName} ❤️`,
      occasion: occasionLabel,
      yourName,
      herName: lovedOneName,
      coupleNames: `${yourName} & ${lovedOneName}`,
      relationshipType: relationshipRaw,
      websiteStyle,
      targetDate: `${year}-01-01T00:00:00`,
      passedMessage: preset.cdCompletedTitle,
    },
    loader: {
      message: `Opening a ${occasionLabel.toLowerCase()} universe for ${displayLoved}...`,
      subtext: "Please turn your sound on for the full experience",
    },
    hero: {
      eyebrow: preset.eyebrow,
      title: pickVariant(preset.heroTitles, variationSeed),
      subtitle: preset.heroSub,
      buttonText: "Open Your Surprise 💌",
      photo: {
        src: heroPhotoObj ? heroPhotoObj.url : "",
        suggestedPath: "",
        caption: `${yourName} & ${displayLoved} — ${occasionLabel}`,
        alt: `${yourName} and ${lovedOneName}`,
        objectPosition: "center 25%",
      },
    },
    countdown: {
      eyebrow: preset.cdEyebrow,
      title: preset.cdTitle,
      subtitle: `Every moment with you is worth celebrating, ${displayLoved}.`,
      completedTitle: preset.cdCompletedTitle,
      completedSubtitle: preset.cdCompletedSub,
      note: `${occasionLabel} • Crafted with love by ${yourName}`,
    },
    timeline: {
      eyebrow: "Chapter By Chapter",
      title: isFriendship ? "Our Friendship Story" : "Our Story",
      subtitle: `Every moment with ${lovedOneName} is a frame worth keeping forever.`,
      milestones,
    },
    letter: {
      eyebrow: "Sealed With All My Heart",
      title: `A Letter For ${displayLoved}`,
      hint: "Click the golden wax seal to open your letter",
      salutation: `Dearest ${displayLoved}, ${isFriendship ? "💛✨" : "❤️"}`,
      paragraphs: letterParagraphs,
      closing: isFriendship ? "ALWAYS IN YOUR CORNER! 🫂✨" : "WITH ALL MY LOVE. ❤️💍",
      signature: `Forever yours, ${yourName}`,
    },
    futureWife: {
      eyebrow: isFriendship ? "A Bond Written In Gold" : "A Promise Written In Gold",
      title: isFriendship
        ? `To My Bestie Today & Always 🫂✨`
        : occ === "proposal"
        ? `Will You Be My Forever, ${displayLoved}? 💍`
        : `To ${displayLoved}, Always & Forever ❤️💍`,
      paragraphs: [
        marriagePromise ||
          (isFriendship
            ? `No matter how many years pass, ${lovedOneName}, you will always have a best friend in me.`
            : `No matter how many seasons come and go, my heart will always choose you, ${displayLoved}.`),
        futureDreams || `Here is to every beautiful chapter still waiting for us.`,
      ],
      badge: `${occasionLabel}`,
      note: "Always & Forever",
    },
    gallery: {
      eyebrow: "Captured Forever",
      title: "Photo & Video Memories",
      subtitle: "Tap any Polaroid to reveal a shower of hearts or open it in full screen.",
      photos: galleryPhotos,
      videos: galleryVideos,
    },
    music: {
      caption: favoriteSong ? `Our soundtrack: "${favoriteSong}" 🎵` : "Every story has a song... and this one is ours 🎵",
      defaultTrackName: musicName,
      src: musicUrl,
      suggestedPath: "",
      volume: 0.65,
    },
    fireworks: {
      eyebrow: occasionLabel,
      year: preset.fwkDisplay,
      title: preset.fwkTitle,
      subtitle: "May every sky we look up at glow as brightly as the bond we share.",
      buttonText: "Launch More Fireworks ✨",
    },
    finalSurprise: {
      eyebrow: "From The Depth Of My Soul",
      lines: [
        preset.finalWish,
        futureDreams || `To keep seeing that smile on your face,`,
        `to cherish every memory we make,`,
        `and to stand beside you through everything.`,
        "",
        `Thank you for being you, ${displayLoved}.`,
      ],
      closing: isFriendship ? `Always Your Bestie, ${yourName} 🫂✨` : `Forever Yours, ${yourName} ❤️💍`,
      buttonText: occ === "proposal" ? "Answer My Heart 💍" : isFriendship ? "One Last Toast 🥂" : "One Last Promise ❤️",
      revealTitle:
        occ === "proposal"
          ? `Will you marry me, ${displayLoved}? 💍❤️`
          : isFriendship
          ? `Best Friends Forever, ${displayLoved}? 🫂✨`
          : `Will you be my forever, ${displayLoved}? 💍❤️`,
      revealSubtitle: `Crafted with all my heart for ${occasionLabel}.`,
      yesButtonText: occ === "proposal" ? "Yes! A Thousand Times Yes! 💍❤️" : isFriendship ? "Always, Bestie! 💛" : "Yes, Forever ❤️",
      yesMessage: `You just made me the happiest person in every universe, ${lovedOneName}! ❤️✨`,
    },
  };
}

module.exports = {
  buildPersonalizedConfig,
};
