import { expect, test, describe, beforeEach } from "bun:test";
import example_tf from "../tests/__fixtures__/example.tf" with { type: "text" };
import language_tf from "../tests/__fixtures__/language.tf" with { type: "text" };
import { toCST, applyEdits } from "./parser";

describe("Parser", () => {
    let exampleSource = example_tf;
    let languageSource = language_tf;

    beforeEach(() => {
        exampleSource = structuredClone(example_tf);
        languageSource = structuredClone(language_tf);
    });

    describe("toCST()", () => {
        test("should parse example.tf correctly", () => {
            const cst = toCST(exampleSource);
            console.log(cst.rootNode.namedChildren[0]?.namedChildren.length)
            expect(cst.rootNode.text).toEqual(exampleSource);
        });

        test("should parse language.tf correctly", () => {
            const cst = toCST(languageSource);
            console.log(cst.rootNode.namedChildren[0]?.namedChildren.length)
            expect(cst.rootNode.text).toEqual(languageSource);
        });
    });

    describe("applyEdits()", () => {
        test("todo", () => {
            expect(true).toBe(true);
        });
    });
});