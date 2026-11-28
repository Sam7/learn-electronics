/** Disjoint sets with a stable representative for each group of joined nets or holes. */
export class NetGroups {
  private readonly parents: Map<string, string>;

  constructor(ids: Iterable<string>) {
    this.parents = new Map(Array.from(ids, id => [id, id]));
  }

  representative(id: string): string {
    let root = id;
    let parent = this.parents.get(root);
    if (parent === undefined) throw new Error(`Unknown connectivity identifier ${id}`);
    while (parent !== root) {
      root = parent;
      parent = this.parents.get(root)!;
    }
    while (id !== root) {
      const next = this.parents.get(id)!;
      this.parents.set(id, root);
      id = next;
    }
    return root;
  }

  join(a: string, b: string): void {
    const left = this.representative(a);
    const right = this.representative(b);
    if (left === right) return;
    if (left < right) this.parents.set(right, left);
    else this.parents.set(left, right);
  }
}
