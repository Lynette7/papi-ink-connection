import type { ResultPayload, Enum, Binary, FixedSizeBinary, FixedSizeArray } from 'polkadot-api';
import type { InkDescriptors } from 'polkadot-api/ink';
type AnonymousEnum<T extends {}> = T & {
    __anonymous: true;
};
type MyTuple<T> = [T, ...T[]];
type SeparateUndefined<T> = undefined extends T ? undefined | Exclude<T, undefined> : T;
type Anonymize<T> = SeparateUndefined<T extends FixedSizeBinary<infer L> ? number extends L ? Binary : FixedSizeBinary<L> : T extends string | number | bigint | boolean | void | undefined | null | symbol | Uint8Array | Enum<any> ? T : T extends AnonymousEnum<infer V> ? Enum<V> : T extends MyTuple<any> ? {
    [K in keyof T]: T[K];
} : T extends [] ? [] : T extends FixedSizeArray<infer L, infer T> ? number extends L ? Array<T> : FixedSizeArray<L, T> : {
    [K in keyof T & string]: T[K];
}>;
type T0 = ResultPayload<undefined, Anonymize<T1>>;
type T1 = Enum<{
    "CouldNotReadInput": undefined;
}>;
type StorageDescriptor = {
    "": {
        "key": undefined;
        "value": boolean;
    };
};
type MessagesDescriptor = {
    /**
     * A message that can be called on instantiated contracts.
     * This one flips the value of the stored `bool` from `true`
     * to `false` and vice versa.
     */
    "flip": {
        "message": {};
        "response": Anonymize<T0>;
        "mutates": true;
    };
    /**
     * Simply returns the current value of our `bool`.
     */
    "get": {
        "message": {};
        "response": ResultPayload<boolean, Anonymize<T1>>;
    };
};
type ConstructorsDescriptor = {
    /**
     * Constructor that initializes the `bool` value to the given `init_value`.
     */
    "new": {
        "message": {
            "init_value": boolean;
        };
        "response": Anonymize<T0>;
    };
    /**
     * Constructor that initializes the `bool` value to `false`.
     *
     * Constructors can delegate to other constructors.
     */
    "default": {
        "message": {};
        "response": Anonymize<T0>;
    };
};
type EventDescriptor = Enum<{}>;
export declare const descriptor: InkDescriptors<StorageDescriptor, MessagesDescriptor, ConstructorsDescriptor, EventDescriptor>;
export {};
