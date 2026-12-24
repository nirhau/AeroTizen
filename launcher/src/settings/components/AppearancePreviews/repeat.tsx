export const repeat = (count: number, className: string) =>
  Array.from({ length: count }, (_, index) => <span key={index} class={className} />);
