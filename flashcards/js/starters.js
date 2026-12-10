// Ready-to-use starter decks across school, high school, university and coding.
// Each deck has a subject and a level so the organizer can filter them.
const Starters = (() => {
  const DECKS = [
    {
      id: 'bio-cells',
      name: 'Cell Biology Basics',
      subject: 'Biology',
      level: 'High School',
      cards: [
        { term: 'Mitochondria', definition: "Organelle that produces most of the cell's ATP energy" },
        { term: 'Nucleus', definition: "Membrane-bound organelle that holds the cell's DNA" },
        { term: 'Ribosome', definition: 'Structure where proteins are built from mRNA' },
        { term: 'Photosynthesis', definition: 'Process plants use to turn light, water and CO2 into glucose' },
        { term: 'Osmosis', definition: 'Movement of water across a membrane toward higher solute concentration' }
      ]
    },
    {
      id: 'school-math',
      name: 'Core Maths Facts',
      subject: 'Mathematics',
      level: 'School',
      cards: [
        { term: 'What is a prime number?', definition: 'A number greater than 1 with exactly two factors: 1 and itself' },
        { term: 'What is the area of a triangle?', definition: '(base × height) / 2' },
        { term: 'What is a percentage?', definition: 'A number out of 100, written with the % sign' },
        { term: 'What is the Pythagorean theorem?', definition: 'a² + b² = c² for a right-angled triangle' }
      ]
    },
    {
      id: 'history-wars',
      name: 'World War Key Facts',
      subject: 'History',
      level: 'High School',
      cards: [
        { term: 'When did World War I start?', definition: '1914' },
        { term: 'When did World War II end?', definition: '1945' },
        { term: 'What was the League of Nations?', definition: 'An international organization formed after WWI to keep peace' },
        { term: 'What was the Treaty of Versailles?', definition: 'The 1919 peace treaty that ended WWI with Germany' }
      ]
    },
    {
      id: 'calculus',
      name: 'Calculus Essentials',
      subject: 'Calculus',
      level: 'University',
      cards: [
        { term: 'Derivative of x^n', definition: 'n·x^(n-1)' },
        { term: 'Derivative of sin(x)', definition: 'cos(x)' },
        { term: 'Derivative of e^x', definition: 'e^x' },
        { term: 'Integral of 1/x', definition: 'ln|x| + C' },
        { term: 'What is the chain rule?', definition: 'd/dx f(g(x)) = f′(g(x))·g′(x)' }
      ]
    },
    {
      id: 'algorithms',
      name: 'University Algorithms',
      subject: 'Data Structures & Algorithms',
      level: 'University',
      cards: [
        { term: 'What is Big-O notation?', definition: 'A way to describe how running time or memory grows with input size' },
        { term: 'Binary search - time complexity', definition: 'O(log n)' },
        { term: 'Merge sort - average time complexity', definition: 'O(n log n)' },
        { term: 'Hash table lookup - average time complexity', definition: 'O(1)' },
        { term: 'Dijkstra - used for', definition: 'Finding shortest paths in a graph with non-negative edge weights' },
        { term: 'What is recursion?', definition: 'A function that solves a problem by calling itself on a smaller input' }
      ]
    },
    {
      id: 'python-syntax',
      name: 'Python Syntax & Output',
      subject: 'Python',
      level: 'Coding / Tech',
      cards: [
        { term: 'What does len("hello") return?', definition: '5', code: 'print(len("hello"))' },
        { term: 'Output of: print(2 ** 3)', definition: '8', code: 'print(2 ** 3)' },
        { term: 'Output of: print([1,2,3][-1])', definition: '3', code: 'print([1, 2, 3][-1])' },
        { term: 'Output of: print(7 // 2)', definition: '3', code: 'print(7 // 2)' },
        { term: 'Output of: print("ab" * 3)', definition: 'ababab', code: 'print("ab" * 3)' },
        { term: 'What does this print?', definition: '[0, 1, 4]', code: 'print([x*x for x in range(3)])' }
      ]
    },
    {
      id: 'js-syntax',
      name: 'JavaScript Output Prediction',
      subject: 'JavaScript',
      level: 'Coding / Tech',
      cards: [
        { term: 'Output of: console.log(typeof null)', definition: 'object', code: 'console.log(typeof null)' },
        { term: 'Output of: console.log(0.1 + 0.2 === 0.3)', definition: 'false', code: 'console.log(0.1 + 0.2 === 0.3)' },
        { term: 'Output of: console.log([1,2] + [3])', definition: '1,23', code: 'console.log([1, 2] + [3])' },
        { term: 'Output of: console.log(Math.max())', definition: '-Infinity', code: 'console.log(Math.max())' },
        { term: 'What does const prevent?', definition: 'Reassigning the variable binding (not mutating objects)' }
      ]
    },
    {
      id: 'sql',
      name: 'SQL Essentials',
      subject: 'SQL',
      level: 'Coding / Tech',
      cards: [
        { term: 'What does SELECT do?', definition: 'Reads rows from one or more tables' },
        { term: 'What does a PRIMARY KEY guarantee?', definition: 'Each row is unique and never NULL' },
        { term: 'What does a LEFT JOIN return?', definition: 'All rows from the left table, plus matches from the right' },
        { term: 'Clause that filters groups', definition: 'HAVING' }
      ]
    },
    {
      id: 'cpp-basics',
      name: 'C++ Pointers & Memory',
      subject: 'C++',
      level: 'Coding / Tech',
      cards: [
        { term: 'What does & return on a variable?', definition: 'The memory address of the variable' },
        { term: 'What does * do on a pointer?', definition: 'Dereferences it: accesses the value stored at the address' },
        { term: 'What does delete free?', definition: 'Memory allocated with new' },
        { term: 'Stack vs heap', definition: 'Stack: automatic, fast, limited size. Heap: manual or smart-pointer managed, larger' }
      ]
    }
  ];

  function list() {
    return DECKS.map(d => ({ id: d.id, name: d.name, subject: d.subject, level: d.level, count: d.cards.length }));
  }

  function subjects(level) {
    const set = new Set();
    DECKS.forEach(d => { if (level === 'all' || d.level === level) set.add(d.subject); });
    return [...set].sort();
  }

  // Returns a fresh copy with new ids so the user can edit it safely.
  function build(id) {
    const d = DECKS.find(x => x.id === id);
    if (!d) return null;
    return {
      name: d.name,
      subject: d.subject,
      level: d.level,
      cards: d.cards.map(c => ({
        term: c.term,
        definition: c.definition,
        code: c.code || '',
        isCode: !!c.code
      }))
    };
  }

  return { list, subjects, build };
})();