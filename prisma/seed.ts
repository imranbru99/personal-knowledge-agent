import { hash } from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { PERMISSIONS, ROLE_GRANTS } from "../src/lib/permissions";
import { recallForUser } from "../src/lib/recall";

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(15, 0, 0, 0);
  return date;
}

async function wipe() {
  await prisma.job.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.recallQuery.deleteMany();
  await prisma.noteTag.deleteMany();
  await prisma.note.deleteMany();
  await prisma.memory.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
}

async function main() {
  await wipe();

  const permissionIds = new Map<string, string>();
  for (const permission of PERMISSIONS) {
    const row = await prisma.permission.create({ data: permission });
    permissionIds.set(permission.key, row.id);
  }

  const roleCopy = {
    ADMIN: "Full care of the workspace, including roles and removing accounts.",
    STAFF: "Tends the library, the queue, and the public site. Cannot change roles or delete users.",
    USER: "A personal library of notes, collections, and memories.",
  } as const;

  const roles = new Map<string, string>();
  for (const name of ["ADMIN", "STAFF", "USER"] as const) {
    const role = await prisma.role.create({ data: { name, description: roleCopy[name] } });
    roles.set(name, role.id);
    await prisma.rolePermission.createMany({
      data: ROLE_GRANTS[name].map((key) => ({
        roleId: role.id,
        permissionId: permissionIds.get(key)!,
      })),
    });
  }

  const [adminHash, staffHash, userHash] = await Promise.all([
    hash("Admin12345!", 10),
    hash("Staff12345!", 10),
    hash("User12345!", 10),
  ]);

  const lena = await prisma.user.create({
    data: {
      name: "Lena Cho",
      email: "admin@memoryagent.test",
      passwordHash: adminHash,
      roleId: roles.get("ADMIN")!,
      timezone: "America/Los_Angeles",
      bio: "Keeps the Memory Agent workspace honest: accounts, the recall flag, and the job queue.",
    },
  });
  const owen = await prisma.user.create({
    data: {
      name: "Owen Briggs",
      email: "staff@memoryagent.test",
      passwordHash: staffHash,
      roleId: roles.get("STAFF")!,
      timezone: "America/Chicago",
      bio: "Practice librarian. He renames collections before they become folders nobody will search.",
    },
  });
  const mara = await prisma.user.create({
    data: {
      name: "Mara Ellison",
      email: "user@memoryagent.test",
      passwordHash: userHash,
      roleId: roles.get("USER")!,
      timezone: "America/Los_Angeles",
      bio: "Independent operations consultant in Portland. Two retainers, a Thursday writing block, and a bias for writing the handoff down before the wifi drops.",
      digestEnabled: true,
    },
  });

  const shelves = {
    northwind: await prisma.collection.create({
      data: {
        name: "Northwind Logistics",
        description: "Dispatch handoff, the night yard, and Priya Raman’s request for a one-page decision.",
        userId: mara.id,
      },
    }),
    harbor: await prisma.collection.create({
      data: {
        name: "Harbor & Pine Studio",
        description: "Kickoffs, fee conversations, and the written brief Elena Voss actually wants.",
        userId: mara.id,
      },
    }),
    field: await prisma.collection.create({
      data: {
        name: "Field Notes",
        description: "Methods Mara reuses: reviews, questions, and what to capture before leaving a room.",
        userId: mara.id,
      },
    }),
    personal: await prisma.collection.create({
      data: {
        name: "Personal Practice",
        description: "The calendar and energy that keep the client work from eating the writing.",
        userId: mara.id,
      },
    }),
    library: await prisma.collection.create({
      data: {
        name: "Library desk",
        description: "Owen’s rules for names that will still be searchable in six months.",
        userId: owen.id,
      },
    }),
  };

  const noteSeeds: {
    title: string;
    body: string;
    collectionId: string | null;
    userId: string;
    tags: string[];
    pinned?: boolean;
    days: number;
    indexed?: boolean;
  }[] = [
    {
      title: "Dispatch handoff, as it actually works",
      body: "After the Tuesday night ride-along I stopped treating the handoff as a checklist. Joel Hart’s crew leaves the dock with a whiteboard photo, a radio call, and a yellow card on the clipboard. The software screen is updated later, often by Priya Raman’s coordinator in the morning. The gap is not laziness. The night shift does not trust a form that refuses to save when the yard wifi drops.\n\nWhat we should design for is a handoff that can be written in under two minutes and still names the trailer, the exception, and the person who owns the morning. The yellow card is the prototype. We should not replace it until the new note is as fast.\n\nOpen question for Priya: who is allowed to close an exception, and what happens to a card that never gets typed in.",
      collectionId: shelves.northwind.id,
      userId: mara.id,
      tags: ["dispatch", "handoff", "logistics"],
      pinned: true,
      days: 2,
      indexed: true,
    },
    {
      title: "Tuesday workshop: redesign the morning stand-up",
      body: "The stand-up is currently a tour of the board. People report status and leave the exception for later. I want the next workshop to start from one yellow card, not from the whole yard.\n\nPlan for the room: Joel walks one real card from last night. Priya names the decision it is waiting on. We time how long it takes to say trailer, exception, and owner. If it takes more than two minutes, the form is still too proud.\n\nI will bring three printed cards and no slides. The whiteboard stays. We are designing with the tool they already trust.",
      collectionId: shelves.northwind.id,
      userId: mara.id,
      tags: ["workshop", "facilitation", "handoff"],
      days: 6,
    },
    {
      title: "Stakeholder map after the March ride-along",
      body: "Priya Raman, COO, wants a one-page decision she can take to the Monday staff meeting. She is not asking for a system diagram.\n\nJoel Hart, dispatch lead, owns the night. He will defend the yellow card because it has never lost a trailer. He will ignore a tool that needs the yard wifi.\n\nThe morning coordinator types cards when she can. She is the person who feels the gap, and she is not in the workshop invite yet. I owe Priya that name before Thursday.",
      collectionId: shelves.northwind.id,
      userId: mara.id,
      tags: ["stakeholders", "logistics"],
      days: 12,
    },
    {
      title: "Phase two proposal, priced in plain language",
      body: "Phase one was the ride-along and the map. Phase two is four Tuesday mornings and a written handoff the night shift will actually use.\n\nI am holding the fee at the number we said in February, not the number I wish I had said. The extra day I spent in the yard was my learning, not their invoice. If Priya wants a fifth session for the morning coordinator, that is a separate line, said out loud.\n\nI will send the one-pager before I send a deck.",
      collectionId: shelves.northwind.id,
      userId: mara.id,
      tags: ["pricing", "follow-up"],
      pinned: true,
      days: 18,
    },
    {
      title: "Harbor & Pine kickoff agenda, version three",
      body: "Elena Voss does not want a discovery workshop that discovers what the studio already knows. Version three of the kickoff starts with the last project that hurt, not with a blank canvas.\n\nOrder of the morning: Sam Ibarra shows the shared drive as it is. Elena names the decision that got lost. We write one brief outline before lunch: purpose, constraints, the person who can say no.\n\nI cut the icebreaker. They have worked together for nine years. The scarce thing is a sentence everyone can find later.",
      collectionId: shelves.harbor.id,
      userId: mara.id,
      tags: ["kickoff", "studio", "facilitation"],
      days: 4,
    },
    {
      title: "Decision log: the Harbor & Pine fee",
      body: "Elena pushed back on a written brief because the last consultant delivered a binder and then left. The fee conversation has to answer that memory, not my rate card.\n\nWe agreed the first month is three working sessions and one brief of no more than two pages. If the brief is longer, I have failed the assignment. Travel sits outside the fee. Revisions of the brief are included. A second project is a new conversation.\n\nSam will keep the brief in the project folder they already use. I will not introduce a new drive.",
      collectionId: shelves.harbor.id,
      userId: mara.id,
      tags: ["pricing", "studio"],
      days: 20,
    },
    {
      title: "What I noticed in the studio on Monday",
      body: "The model shop is quiet in a way the conference table is not. People talk about a drawing by pointing, and the decision evaporates when the drawing is rolled up.\n\nSam’s shared drive has a folder called Final and another called Final-FINAL. Neither is the brief Elena remembers agreeing to. The brief she wants is a page that says what was decided, who decided it, and what would make them reopen it.\n\nI left with coffee on my notes and a promise to send the outline by Wednesday. The outline is the product. The folder name is not.",
      collectionId: shelves.harbor.id,
      userId: mara.id,
      tags: ["studio", "research"],
      days: 9,
    },
    {
      title: "Weekly review, the version I will actually do",
      body: "Thursday, forty minutes, notebook closed until the list is short. Three questions: what did a client say that I have not written down, which note is pinned for the wrong reason, and which follow-up is older than ten days.\n\nIf I cannot name the follow-up, it is already leaking. The review is not a journal. It is a pass over the open loops in Northwind and Harbor & Pine.\n\nI keep one personal line at the bottom: did I protect the writing block, or did I give it to a calendar that does not know it exists.",
      collectionId: shelves.field.id,
      userId: mara.id,
      tags: ["review", "personal"],
      days: 1,
    },
    {
      title: "Questions I still owe Priya",
      body: "Who closes an exception when Joel is off. What the morning coordinator is called, because I have been writing “the coordinator” and that is how details disappear. Whether the yellow card is allowed to be the record of truth for a night, with the screen as a morning copy.\n\nI will ask these in the email, not in a meeting where they can be nodded past. One page. Three questions. A proposed answer under each, so she can edit rather than invent.",
      collectionId: shelves.field.id,
      userId: mara.id,
      tags: ["follow-up", "stakeholders"],
      days: 3,
    },
    {
      title: "Reading note: handoffs fail at the edges",
      body: "The useful idea from this week’s reading was not a framework. Handoffs fail where the tool and the shift change at the same time. Northwind changes both at 6 a.m.: night to morning, card to screen.\n\nHarbor & Pine fails at a different edge: the conversation and the file. Elena decides in the room. The file is updated by whoever remembers.\n\nI do not need a new theory. I need the edge named in the note, in the client’s words, before I propose a fix.",
      collectionId: shelves.field.id,
      userId: mara.id,
      tags: ["research", "handoff"],
      days: 27,
    },
    {
      title: "Protecting Thursday writing",
      body: "The writing block is 8 to 11. It is not office hours and it is not a flex slot for a client who is “just in town.” Last month I gave it away twice and then wondered why the brief was late.\n\nThe rule I am keeping: a Thursday meeting has to be about a decision that cannot wait until Friday. Priya’s one-pager can be written inside the block. A status call cannot.\n\nI wrote this down so future me cannot pretend the calendar was the villain.",
      collectionId: shelves.personal.id,
      userId: mara.id,
      tags: ["personal", "review"],
      days: 15,
    },
    {
      title: "Follow-up draft for Joel",
      body: "Joel, the card from dock 4 is the one I keep thinking about. You said the trailer was held for a seal, and the morning would know because the card was on the clipboard, not because the screen said so.\n\nI want to check two things before the workshop. First, is the clipboard the place a stranger could find that card at 6 a.m. Second, if the card were a note on a phone that saved without wifi, would you still want the paper.\n\nNo slides. I will bring the question and a blank card.",
      collectionId: shelves.northwind.id,
      userId: mara.id,
      tags: ["follow-up", "dispatch"],
      days: 8,
    },
    {
      title: "Naming rule for a new collection",
      body: "If a collection name would not be the word someone types six months later, it is the wrong name. Prefer the client or the practice, not the season. “Q2 sprint” is a dead folder. “Northwind Logistics” is a place you can return to.\n\nWhen Mara asks for a shelf, I ask what she would search. If the answer is a person’s name, that name can be a tag. The collection stays with the engagement.",
      collectionId: shelves.library.id,
      userId: owen.id,
      tags: ["naming", "review"],
      days: 5,
    },
    {
      title: "How the recall flag behaves",
      body: "recallEnabled lives in settings. When it is false, the search page still lists SQLite matches, and the ranked recall list stays hidden. Saving a recall is refused until the flag is true again.\n\nThe job queue is a separate promise. MEMORY_INDEX carries a note id and the worker sets indexedAt. Embeddings, when they arrive, should do their work inside that job and write indexedAt only after they succeed. Today the worker stamps the time so the contract can be tested without a vector database.",
      collectionId: null,
      userId: lena.id,
      tags: ["operations"],
      days: 1,
    },
  ];

  const created: { id: string; title: string }[] = [];
  for (const seed of noteSeeds) {
    const when = daysAgo(seed.days);
    const note = await prisma.note.create({
      data: {
        title: seed.title,
        body: seed.body,
        pinned: seed.pinned ?? false,
        indexedAt: seed.indexed ? daysAgo(1) : null,
        collectionId: seed.collectionId,
        userId: seed.userId,
        createdAt: when,
        updatedAt: when,
      },
    });
    for (const name of seed.tags) {
      const tag = await prisma.tag.upsert({ where: { name }, update: {}, create: { name } });
      await prisma.noteTag.create({ data: { noteId: note.id, tagId: tag.id } });
    }
    created.push({ id: note.id, title: note.title });
  }

  const handoff = created.find((note) => note.title.startsWith("Dispatch handoff"));
  const workshop = created.find((note) => note.title.startsWith("Tuesday workshop"));
  if (!handoff || !workshop) throw new Error("Seed notes missing");

  const memories: {
    title: string;
    content: string;
    source: string;
    days: number;
    importance: number;
  }[] = [
    {
      title: "Joel said the whiteboard is the real system",
      content: "On the night shift Joel tapped the whiteboard and said the screen is a morning courtesy. The yellow card is what the next driver trusts. I believed him because he did not say it for my benefit. He said it while looking for a marker that still worked.",
      source: "Night shift ride-along",
      days: 1,
      importance: 5,
    },
    {
      title: "Priya asked for one page, not a system",
      content: "Priya stopped me mid-sentence and said she needed a decision she could hold in a Monday meeting. One page. The trailer exception, the owner, and what she is asking the team to change. Everything else can wait in a note.",
      source: "Call with Priya Raman",
      days: 2,
      importance: 5,
    },
    {
      title: "The dock 4 seal, almost lost",
      content: "I had written “dock 4” in a margin and then could not find it the next morning. The detail was a seal delay, not a missing trailer. I only recovered it because the yellow card phrase was still in the dispatch note. That is the whole argument for this library.",
      source: "Morning reconstruction",
      days: 3,
      importance: 4,
    },
    {
      title: "Elena does not want another binder",
      content: "Elena was polite and then specific. The last written brief was a binder nobody opened. She will read two pages. She will not read a workshop mural. If I send a long brief I am repeating the consultant she already hired.",
      source: "Studio interview with Elena Voss",
      days: 11,
      importance: 5,
    },
    {
      title: "Sam opened Final-FINAL",
      content: "Sam Ibarra laughed once, then opened the shared drive. Final and Final-FINAL sat next to each other. He said the real decision lives in Elena’s notebook, and the drive is where files go so nobody has to argue about where they went.",
      source: "Harbor & Pine studio visit",
      days: 16,
      importance: 4,
    },
    {
      title: "The weekly review clicked on the train",
      content: "Between Portland and Seattle I wrote the three review questions and felt the week get smaller. Not profound. Just short enough that I might do it on a Thursday when a client is loud.",
      source: "Train, weekly review",
      days: 22,
      importance: 2,
    },
    {
      title: "I missed a follow-up and the note caught it",
      content: "Joel’s question about the clipboard had been sitting for nine days. I found it because I searched “clipboard”, not because I remembered the promise. The embarrassment was useful. The search was the point.",
      source: "Weekly review",
      days: 30,
      importance: 3,
    },
    {
      title: "First coffee with Elena",
      content: "Elena ordered for the table and then asked what I had noticed that was not a process. I said the model shop was where decisions were pointed at, and the conference room was where they were talked away from. She nodded like that was the meeting.",
      source: "First coffee, Harbor & Pine",
      days: 80,
      importance: 3,
    },
    {
      title: "A quiet hour that did not need a framework",
      content: "Nothing client-shaped happened. I walked the river and did not take a note. Importance one, on purpose, so the library can hold a day that was only a day.",
      source: "Personal",
      days: 45,
      importance: 1,
    },
  ];

  for (const memory of memories) {
    const when = daysAgo(memory.days);
    await prisma.memory.create({
      data: {
        title: memory.title,
        content: memory.content,
        source: memory.source,
        happenedOn: when,
        importance: memory.importance,
        userId: mara.id,
        createdAt: when,
      },
    });
  }

  for (const [query, days] of [
    ["yellow card", 2],
    ["elena brief", 6],
  ] as const) {
    const { hits } = await recallForUser(mara.id, query);
    await prisma.recallQuery.create({
      data: { userId: mara.id, query, resultCount: hits.length, createdAt: daysAgo(days) },
    });
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: mara.id,
        title: "Thursday writing block",
        body: "The block is tomorrow morning. A status call is not a reason to give it away.",
        read: false,
      },
      {
        userId: mara.id,
        title: "Dispatch note indexed",
        body: "The handoff note has an indexedAt stamp. Embeddings are not here yet. The queue contract is.",
        read: true,
      },
      {
        userId: owen.id,
        title: "A seasonal folder name",
        body: "If you see a collection called Q2, ask what someone would type in six months.",
        read: false,
      },
      {
        userId: lena.id,
        title: "Recall is on",
        body: "recallEnabled is true. Turn it off in settings if you want search without ranking.",
        read: true,
      },
    ],
  });

  await prisma.job.create({
    data: {
      type: "MEMORY_INDEX",
      payload: JSON.stringify({ noteId: handoff.id }),
      status: "DONE",
      attempts: 1,
      userId: lena.id,
      startedAt: daysAgo(1),
      finishedAt: daysAgo(1),
    },
  });
  await prisma.job.create({
    data: {
      type: "MEMORY_INDEX",
      payload: JSON.stringify({ noteId: workshop.id }),
      status: "PENDING",
      attempts: 0,
      userId: mara.id,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: lena.id, action: "seed", entity: "Workspace", meta: "Sample library loaded for Mara Ellison." },
      { userId: mara.id, action: "create", entity: "Note", entityId: handoff.id, meta: "Dispatch handoff, as it actually works" },
      { userId: lena.id, action: "run", entity: "Job", entityId: handoff.id, meta: "MEMORY_INDEX done" },
    ],
  });

  await prisma.mediaAsset.createMany({
    data: [
      {
        filename: "dispatch-map.svg",
        mimeType: "image/svg+xml",
        url: "/media/dispatch-map.svg",
        alt: "A sketch of docks 1, 2, and 4 with the yellow card called out.",
        userId: mara.id,
      },
      {
        filename: "studio-notes.svg",
        mimeType: "image/svg+xml",
        url: "/media/studio-notes.svg",
        alt: "Stacked sheets labeled kickoff, with three lines a brief should keep.",
        userId: mara.id,
      },
    ],
  });

  await prisma.setting.createMany({
    data: [
      { key: "recallEnabled", value: "true" },
      { key: "siteName", value: "Memory Agent" },
      { key: "supportEmail", value: "hello@memoryagent.test" },
    ],
  });

  await prisma.blogPost.create({
    data: {
      slug: "weekly-review-keeps-context",
      title: "How a weekly review keeps a consulting practice from leaking context",
      excerpt: "Forty minutes on Thursday is enough, if the questions are about open loops and not about your mood.",
      published: true,
      publishedAt: daysAgo(12),
      authorId: lena.id,
      content: `A consulting week leaks in small places. A name you meant to learn. A fee you said out loud and then did not write down. A card on a clipboard that never became a sentence you can find.

## Three questions, not a journal

The review that survives a busy Thursday is short. What did a client say that is not in a note yet. Which pinned note is pinned out of guilt. Which follow-up is older than ten days.

If you cannot name the follow-up, it has already left. The review is a pass over open loops, not a diary of how the week felt.

## Search is part of the review

The point of writing the dock number down is the morning you cannot remember which dock it was. A search for the words you do remember — yellow card, seal, clipboard — should bring the note back, with newer and more important matches first.

That ranking is ordinary arithmetic. It is not a model of your mind. It is a way to stop last year’s binder from sitting on top of Tuesday’s promise.

## Protect the block

Give the review a time that is not a flex slot. A status call can wait. A decision that will be wrong by Friday cannot. Write the rule down, or the calendar will invent a kinder story about why the brief was late.`,
    },
  });

  await prisma.blogPost.create({
    data: {
      slug: "after-a-client-workshop",
      title: "What to write down after a client workshop",
      excerpt: "Leave with the decision, the person who can reopen it, and the sentence they would search for later.",
      published: true,
      publishedAt: daysAgo(28),
      authorId: lena.id,
      content: `The workshop felt clear in the room. By Wednesday the clarity has become a photograph of a whiteboard and three people who remember three different decisions.

## Capture the edge, not the whole meeting

Write where the work changes hands. Night to morning. Conversation to file. The tool and the shift often change together, and that is where the note matters.

Name the person who owns the next step in their words. “The coordinator” is how a detail disappears. A name is something you can search.

## One page they will open

If the last consultant left a binder, do not leave another one. A brief that says what was decided, who decided it, and what would reopen it is enough. Put it where they already keep files.

## Then make it findable

Title the note with the words you will type later. Tag the client’s language, not your framework. A collection named for the season will be empty in six months. A collection named for the studio will not.

The memory of the room can sit beside the note: when it happened, how important it was, and the source, whether that was a ride-along or a cup of coffee. The note is the decision. The memory is the reason you trust it.`,
    },
  });

  await prisma.testimonial.createMany({
    data: [
      {
        name: "Priya Raman",
        role: "COO, Northwind Logistics (sample)",
        quote: "I asked for one page I could take into Monday. The notes made the night shift visible without making us adopt a new religion.",
        published: true,
      },
      {
        name: "Elena Voss",
        role: "Principal, Harbor & Pine Studio (sample)",
        quote: "She wrote down the decision we had already made and stopped before it became a binder.",
        published: true,
      },
      {
        name: "Sam Ibarra",
        role: "Studio manager (sample)",
        quote: "I can find the brief by the words we actually use. Final-FINAL is no longer the system.",
        published: true,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Field Notes",
        priceLabel: "$0",
        description: "A personal library for one working life.",
        features: "Notes, collections, and tags\nMemories with importance\nSearch across your own words\nA sample of ranked recall",
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Studio",
        priceLabel: "$12 / month",
        description: "For a solo practice that reviews the week on purpose.",
        features: "Everything in Field Notes\nPinned notes on the dashboard\nSaved recalls\nCSV export of notes",
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Practice",
        priceLabel: "$29 / month",
        description: "For a small staff who share the care of a library.",
        features: "Staff and admin roles\nAudit log and job queue\nPublic site: journal, pricing, messages\nRoom for a future embedding step",
        highlighted: false,
        sortOrder: 3,
      },
    ],
  });

  await prisma.contactMessage.create({
    data: {
      name: "Jonah Hale",
      email: "jonah@hale-studio.test",
      subject: "Do client notes stay separate from personal memories?",
      message: "I run a four-person studio. Before I put a real project in a tool like this, I want to know whether a client collection and a personal memory can live side by side without becoming the same pile. The sample with Harbor & Pine suggests they can. Is that the design, or only the story?",
      status: "NEW",
      createdAt: daysAgo(4),
    },
  });

  console.log("Seeded Memory Agent.");
  console.log("admin@memoryagent.test / Admin12345!");
  console.log("staff@memoryagent.test / Staff12345!");
  console.log("user@memoryagent.test / User12345!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
