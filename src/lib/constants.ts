export const constants = {
    limits: {
        news: {
            title: { min: 1, max: 20 },
            content: { bytesmin: 0, bytesmax: 1048576 },
        },
        link: {
            tag: { min: 0, max: 10 },
            label: { min: 1, max: 15 },
            href: { min: 0, max: 200 },
        },
        account: {
            id: { min: 1, max: 5 },
            name: { min: 2, max: 10 },
            password: { min: 0, max: 20 },
            tag: { min: 0, max: 10 },
            slogan: { min: 0, max: 50 },
        },
        contribution: {
            label: { min: 1, max: 20 },
        },
        discuss: {
            title: { min: 1, max: 30 },
            content: { bytesmin: 1, bytesmax: 10240 },
        },
        chat: {
            content: { min: 1, max: 500 },
        },
        resource: {
            title: { min: 1, max: 30 },
            tag: { min: 0, max: 10 },
            content: { bytesmin: 1, bytesmax: 1048576 },
            score: { min: 0, max: 7 }
        },
        party: {
            name: { min: 1, max: 30 },
            content: { bytesmin: 1, bytesmax: 1048576 },
        },
    },
    breakpoints: {
        nameColor: {
            grayBlue: 0,
            blueGreen: 20,
            greenOrange: 70,
            orangeRed: 130,
        },
    },
    pageSize: {
        news: 1,
        account: 10,
        discuss: 10,
        chat: 10,
        resource: 10,
        party: 10,
    },
    format: {
        N: /^\d+$/,
        account: {
            id: /^[A-Za-z0-9_-]+$/,
        },
    },
} as const;