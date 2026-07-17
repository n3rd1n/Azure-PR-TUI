export type Type = {
    id: string
    name: string
}

export function create(): Type {
    return {
        id: "",
        name: "",
    }
}
