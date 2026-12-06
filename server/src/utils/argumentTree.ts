interface TreeItem {
  _id: string;
  parentId: string | null;
}

export type ArgumentNode<T extends TreeItem> = T & {
  children: ArgumentNode<T>[];
};

export function buildArgumentTree<T extends TreeItem>(
  argumentsList: T[],
): ArgumentNode<T>[] {
  const map = new Map<string, ArgumentNode<T>>();

  const roots: ArgumentNode<T>[] = [];

  // First pass: create all nodes.
  for (const argument of argumentsList) {
    map.set(argument._id, {
      ...argument,
      children: [],
    });
  }

  // Second pass: connect children to parents.
  for (const argument of argumentsList) {
    const node = map.get(argument._id)!;

    if (argument.parentId === null) {
      roots.push(node);
      continue;
    }

    const parent = map.get(argument.parentId);

    if (!parent) {
      throw new Error(`Missing parent for argument ${argument._id}`);
    }

    parent.children.push(node);
  }

  return roots;
}
