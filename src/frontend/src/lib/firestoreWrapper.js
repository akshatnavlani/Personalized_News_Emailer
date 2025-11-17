// Lightweight wrapper that dynamically imports firebase/firestore when its
// helpers are invoked. This avoids loading the real SDK at module import
// time (which prevents tests from being able to mock the module).
export async function doc(db, ...args) {
	const mod = await import('firebase/firestore');
	return mod.doc(db, ...args);
}

export async function updateDoc(ref, data) {
	const mod = await import('firebase/firestore');
	return mod.updateDoc(ref, data);
}

export async function getDoc(ref) {
	const mod = await import('firebase/firestore');
	return mod.getDoc(ref);
}

export async function setDoc(ref, data) {
	const mod = await import('firebase/firestore');
	return mod.setDoc(ref, data);
}

export default {
	doc,
	updateDoc,
	getDoc,
	setDoc
};
