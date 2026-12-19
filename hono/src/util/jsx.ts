const css = (strings: readonly string[] | ArrayLike<string>, ...values: unknown[]): string => String.raw({ raw: strings }, ...values);

export { css };
