export const mockCards = [
  {
    id: "c1",
    listId: "l1",
    title: "Design login page",
    position: 1,
    labels: [{ id: "lb1", name: "Frontend", color: "#61bd4f" }],
    dueDate: "2026-11-20",
    assignees: [{ id: "u1", name: "Sara Ali" }, { id: "u2", name: "Omar" }],
    commentCount: 2,
    description: "Create wireframes and implement the login and registration screens.",
    completed: true,
    comments: [
      {
        id: "cm1",
        authorId: "u1",
        authorName: "Sara Ali",
        text: "Wireframes are done. Moving to implementation.",
        createdAt: "2026-11-18T10:30:00Z",
      },
      {
        id: "cm2",
        authorId: "u2",
        authorName: "Omar",
        text: "Looks good! Let me know when it is ready for testing.",
        createdAt: "2026-11-17T14:00:00Z",
      },
    ],
  },
  {
    id: "c2",
    listId: "l1",
    title: "Set up database",
    position: 2,
    labels: [],
    dueDate: null,
    assignees: [{ id: "u2", name: "Omar" }],
    commentCount: 0,
    description: "Configure PostgreSQL and create the schema for users, boards, lists, and cards.",
    completed: false,
    comments: [],
  },
  {
    id: "c3",
    listId: "l2",
    title: "Write API docs",
    position: 1,
    labels: [{ id: "lb2", name: "Docs", color: "#f2d600" }],
    dueDate: "2026-11-26",
    assignees: [],
    commentCount: 1,
    description: "Document the REST API endpoints and their usage.",
    completed: false,
    comments: [
      {
        id: "cm3",
        authorId: "u3",
        authorName: "Sara Ali",
        text: "API documentation is almost complete. Just need to add some examples.",
        createdAt: "2026-11-25T09:00:00Z",
      },
    ],
  },
  {
    id: "c4",
    listId: "l2",
    title: "Review pull requests",
    position: 2,
    labels: [],
    dueDate: "2026-12-10",
    assignees: [{ id: "u1", name: "Sara Ali" }],
    commentCount: 0,
    description: "Review open PRs from team members before the integration session.",
    completed: false,
    comments: [],
  },
];

export const mockLists = [
  { id: "l1", title: "To Do" },
  { id: "l2", title: "In Progress" },
];
export const mockBoards = [
  { id: 1, title: "University Project", background: "#0079BF", owner: "nour@example.com", members: ["nour@example.com", "ahmed@example.com"] },
  { id: 2, title: "Personal Tasks", background: "#519839", owner: "ahmed@example.com", members: ["ahmed@example.com", "nour@example.com"] },
  { id: 3, title: "AI Research", background: "#89609E", owner: "nour@example.com", members: ["nour@example.com", "mariam@example.com"] },
];
export const boardMembers = [
  { id: "u1", name: "Sara Ali" },
  { id: "u2", name: "Omar" },
  { id: "u3", name: "Mal" },
  { id: "u4", name: "Lina" },
];

export const boardLabels = [
  { id: "lb1", name: "Frontend", color: "#61bd4f" },
  { id: "lb2", name: "Docs",     color: "#f2d600" },
  { id: "lb3", name: "Backend",  color: "#ff9f1a" },
  { id: "lb4", name: "Bug",      color: "#eb5a46" },
];
export default mockBoards;